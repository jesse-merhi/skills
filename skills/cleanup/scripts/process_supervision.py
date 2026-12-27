"""Runs a command from a second process that outlives a killed launcher, and stops everything the command started.

`game-dev` and `skill-scratch` share this. The command inherits a file with a shared lock on it, so the lock says whether
anything it started is left, and lsof says what, even in process groups of its own."""
from contextlib import suppress
import fcntl
import os
import re
import shutil
import signal
import subprocess
import time

# Those this process received, first one first.
signals = []
worker = None
forwarded = False


def on_signal(received, _):
    # Forward immediately, including while the launcher sleeps between checks.
    if not signals:
        signals.append(received)
    forward()


def forward():
    global forwarded
    if worker and not forwarded:
        forwarded = True
        with suppress(ProcessLookupError):
            os.kill(worker, signals[0])


def start_worker():
    """Forks, and returns whether this is the new process.

    Nothing can catch SIGKILL. So the worker, in a session that a kill of the launcher's group doesn't reach, does the
    work, and cleans up when it sees that its parent is gone."""
    global worker
    started = os.fork()
    if not started:
        os.setsid()
        return True
    worker = started
    if signals:  # A signal arrived during fork, before the launcher knew its worker's pid.
        forward()
    return False


def wait_for_worker(owner=None):
    """Returns the worker's exit code, or minus the signal that killed it. Stops it if `owner`, this one's parent, goes."""
    global worker
    while not (ended := os.waitpid(worker, os.WNOHANG))[0]:
        if owner and os.getppid() != owner:
            on_signal(signal.SIGTERM, None)
        time.sleep(0.05)
    worker = None  # its pid can now become somebody else's
    status = ended[1]
    return os.WEXITSTATUS(status) if os.WIFEXITED(status) else -os.WTERMSIG(status)


def start_command(command, marker, env=None, **streams):
    """Keep outer jobs' locks through nesting, without passing unrelated open files to the command."""
    def identity(fd):
        info = os.fstat(fd)
        return f"{fd}:{info.st_dev}:{info.st_ino}"

    fcntl.flock(marker, fcntl.LOCK_SH)
    markers = {marker: identity(marker)}
    # An intermediate program may have closed a marker or reused its descriptor for a different file.
    for entry in os.environ.get("SKILL_JOB_MARKERS", "").split():
        with suppress(ValueError, OverflowError, OSError):
            fd = int(entry.partition(":")[0])
            if fd > 2 and os.get_inheritable(fd) and entry == identity(fd):
                markers[fd] = entry
    child_env = dict(os.environ if env is None else env, SKILL_JOB_MARKERS=" ".join(markers.values()))
    return subprocess.Popen(command, start_new_session=True, pass_fds=tuple(markers), env=child_env, **streams)


def group_alive(group):
    with suppress(OSError):
        os.killpg(group, 0)
        return True
    return False


def is_over(lock, groups):
    """Whether nothing holds the lock and no group is left. Forgets groups that are gone, as their numbers get reused."""
    groups.intersection_update([group for group in groups if group_alive(group)])
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        fcntl.flock(lock, fcntl.LOCK_SH)  # a failed upgrade can lose the shared lock
        return False
    return not groups


def holding_groups(path, lock):
    """The process groups of whatever has the locked file open for writing, which only the command's processes do."""
    def is_original():
        with suppress(OSError):
            return os.path.samestat(os.lstat(path), os.fstat(lock))
        return False

    lsof = shutil.which("lsof") or "/usr/sbin/lsof"
    with suppress(OSError, subprocess.TimeoutExpired):
        if is_original():
            # The group comes from lsof too, because a process can end before anyone else could ask for its group.
            listed = subprocess.run([lsof, "-F", "pga", str(path)], capture_output=True, text=True, timeout=10).stdout
            if is_original():  # or these could be strangers with another file open
                return {int(group) for group, files in re.findall(r"^p\d+\ng(\d+)\n((?:[^p].*\n)*)", listed, re.M)
                        if re.search("^a[wu]", files, re.M)} - {os.getpgrp()}
    return set()


def end_all(path, lock, process=None, term_grace=3, kill_grace=3):
    """Stops everything the command started, and returns whether that worked.

    `lock` is this process's own read-only open of the file at `path`. Whole groups are stopped, because a holder's
    children may have closed the file."""
    groups = {process.pid} if process else set()

    def over():
        if process:
            process.poll()
        return is_over(lock, groups)

    for number, grace in ((signal.SIGTERM, term_grace), (signal.SIGKILL, kill_grace)):
        until, told = time.monotonic() + grace, set()

        def tell():
            for group in groups - told:
                with suppress(OSError):
                    os.killpg(group, number)
            told.update(groups)

        if over():
            return True
        # Those already known first, because looking for the others can take a while on a busy computer.
        tell()
        while not over() and time.monotonic() < until:
            groups |= holding_groups(path, lock)
            tell()
            # lsof is too slow to ask again at once.
            look_again = min(until, time.monotonic() + 0.5)
            while not over() and time.monotonic() < look_again:
                time.sleep(0.02)
    return over()
