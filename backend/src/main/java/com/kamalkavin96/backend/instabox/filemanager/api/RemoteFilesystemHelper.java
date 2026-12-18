package com.kamalkavin96.backend.instabox.filemanager.api;

/** Fixed helper; all untrusted paths are data passed on stdin, never shell code. */
final class RemoteFilesystemHelper {
    private RemoteFilesystemHelper() {}
    static final String SCRIPT = """
import ctypes
import errno
import hashlib
import json
import os
import shutil
import stat
import sys

def error(status, message):
    raise Failure(status, message)

class Failure(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status

def classify(exc):
    if isinstance(exc, Failure):
        return exc.status, str(exc)
    if isinstance(exc, FileNotFoundError):
        return 404, 'File or directory not found'
    if isinstance(exc, FileExistsError):
        return 409, 'Destination already exists'
    if isinstance(exc, PermissionError):
        return 403, 'Permission denied'
    if isinstance(exc, OSError):
        if exc.errno == errno.ENOSPC:
            return 507, 'Remote disk is full'
        if exc.errno in (errno.ENOTEMPTY, errno.EEXIST):
            return 409, 'Directory is not empty or destination already exists'
        if exc.errno == errno.EXDEV:
            return 409, 'Cross-filesystem rename is not supported'
    return 400, 'Remote filesystem operation failed'

def entry(path):
    # Canonicalize the parent, not the final entry (delete/rename a link itself).
    if not isinstance(path, str) or not path.startswith('/') or '\\x00' in path:
        error(400, 'Invalid remote path')
    if path == '/':
        return '/'
    return os.path.join(os.path.realpath(os.path.dirname(path)), os.path.basename(path))

def mutable(path):
    path = entry(path)
    if path == '/':
        error(403, 'Root directory cannot be modified')
    return path

def info(path):
    p = entry(path)
    s = os.lstat(p)
    return {'path': p, 'mode': stat.filemode(s.st_mode), 'size': s.st_size,
            'mtime': s.st_mtime_ns // 1000000, 'atime': s.st_atime_ns // 1000000,
            'uid': s.st_uid, 'gid': s.st_gid}

def rename_no_replace(src, dst):
    # Linux renameat2(RENAME_NOREPLACE), atomically rejects existing targets.
    fn = getattr(ctypes.CDLL(None, use_errno=True), 'renameat2', None)
    if fn is None:
        error(501, 'Atomic no-overwrite rename is unavailable; select SFTP')
    fn.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
    fn.restype = ctypes.c_int
    if fn(-100, os.fsencode(src), -100, os.fsencode(dst), 1):
        code = ctypes.get_errno()
        if code in (errno.ENOSYS, errno.EINVAL, errno.EOPNOTSUPP):
            error(501, 'Atomic no-overwrite rename is unavailable; select SFTP')
        raise OSError(code, os.strerror(code))

def scan(path, depth, budget, allow_links):
    if depth > args['maxDepth'] or budget[0] >= args['maxEntries']:
        error(413, 'Recursive operation limit exceeded')
    budget[0] += 1
    m = os.lstat(path).st_mode
    if stat.S_ISDIR(m):
        with os.scandir(path) as children:
            for child in children:
                scan(child.path, depth + 1, budget, allow_links)
    elif not allow_links and not stat.S_ISREG(m):
        error(400, 'Copying symbolic links or special files is unsupported')

def transfer(src, dst, move, budget, skip=False):
    src, dst = mutable(src), mutable(dst)
    if src == dst or dst.startswith(src + '/'):
        error(400, 'Cannot transfer an entry into itself')
    if os.path.lexists(dst):
        if skip:
            return 'SKIPPED'
        error(409, 'Destination already exists')
    if move:
        rename_no_replace(src, dst)
    else:
        scan(src, 0, budget, False)
        # Stage copy under a random sibling before atomically publishing.
        import tempfile
        with tempfile.TemporaryDirectory(prefix='.filemanager-copy-', dir=os.path.dirname(dst)) as temporary:
            staged = os.path.join(temporary, 'entry')
            if stat.S_ISDIR(os.lstat(src).st_mode):
                shutil.copytree(src, staged, symlinks=True)
            else:
                shutil.copy2(src, staged, follow_symlinks=False)
            rename_no_replace(staged, dst)
    return 'SUCCESS'

def stage_path(path, target):
    stage = mutable(path)
    if os.path.dirname(stage) != os.path.dirname(target) or not os.path.basename(stage).startswith('.filemanager-api-'):
        error(400, 'Invalid staging path')
    if not stat.S_ISREG(os.lstat(stage).st_mode):
        error(400, 'Invalid staging file')
    return stage

def digest(path):
    # Bound editor reads and reject symlink/special files.
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    with os.fdopen(os.open(path, flags), 'rb') as f:
        st = os.fstat(f.fileno())
        if not stat.S_ISREG(st.st_mode):
            error(400, 'Operation requires a regular file')
        if st.st_size > args['maxEdit']:
            error(413, 'File exceeds editor limit')
        data = f.read(args['maxEdit'] + 1)
        if len(data) > args['maxEdit']:
            error(413, 'File exceeds editor limit')
        return hashlib.sha256(data).hexdigest(), st

def one(operation, path, destination=None):
    p = mutable(path)
    if operation == 'create-file':
        fd = os.open(p, os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o644)
        os.close(fd)
    elif operation == 'mkdir':
        os.mkdir(p)
    elif operation == 'rename':
        dst = mutable(destination)
        if p == dst or dst.startswith(p + '/'):
            error(400, 'Invalid destination')
        rename_no_replace(p, dst)
    elif operation == 'duplicate':
        transfer(p, destination, False, [0])
    elif operation == 'publish':
        stage = stage_path(args['stage'], p)
        # link is atomic and fails if the destination exists, including dangling links.
        try:
            os.chmod(stage, 0o644)
            os.link(stage, p, follow_symlinks=False)
        finally:
            os.unlink(stage)
    elif operation == 'replace':
        stage = stage_path(args['stage'], p)
        try:
            if not os.access(p, os.W_OK):
                error(403, 'File is not writable')
            version, previous = digest(p)
            if version != args['version']:
                error(409, 'File has changed since it was opened')
            os.chmod(stage, stat.S_IMODE(previous.st_mode) & 0o777)
            os.replace(stage, p)
        finally:
            if os.path.lexists(stage):
                os.unlink(stage)
        return info(p)
    elif operation == 'cleanup':
        # Only the random stage generated by the backend may be removed.
        if not os.path.basename(p).startswith('.filemanager-api-'):
            error(400, 'Invalid staging path')
        if os.path.lexists(p):
            os.unlink(p)
    else:
        error(400, 'Unsupported file operation')
    return {}

def bulk(operation):
    rows = []
    budget = [0]
    directory = None
    if operation in ('copy', 'move'):
        directory = os.path.realpath(args['destination'])
        if not os.path.isdir(directory):
            error(400, 'Destination is not a directory')
    for requested in args['paths']:
        dst = None
        try:
            src = mutable(requested)
            if operation == 'delete':
                if stat.S_ISDIR(os.lstat(src).st_mode):
                    if args['recursive']:
                        scan(src, 0, budget, True)
                        shutil.rmtree(src)
                    else:
                        os.rmdir(src)
                else:
                    os.unlink(src)
                result = 'SUCCESS'
            elif operation == 'chmod':
                m = os.lstat(src).st_mode
                if stat.S_ISLNK(m):
                    error(400, 'Cannot change symbolic link permissions')
                os.chmod(src, int(args['permissions'], 8), follow_symlinks=False)
                dst, result = requested, 'SUCCESS'
            elif operation in ('copy', 'move'):
                dst = os.path.join(directory, os.path.basename(src))
                result = transfer(src, dst, operation == 'move', budget, args.get('skip', False))
            else:
                error(400, 'Unsupported bulk operation')
            rows.append({'source': requested, 'destination': dst, 'status': result,
                         'message': 'Destination already exists' if result == 'SKIPPED' else 'Operation completed'})
        except Exception as exc:
            _, message = classify(exc)
            rows.append({'source': requested, 'destination': dst, 'status': 'FAILED', 'message': message})
    return {'results': rows}

try:
    args = json.load(sys.stdin)
    operation = args['operation']
    if operation == 'stat':
        result = info(args['path'])
    elif operation in ('delete', 'copy', 'move', 'chmod'):
        result = bulk(operation)
    else:
        result = one(operation, args['path'], args.get('destination'))
    print(json.dumps({'ok': True, **result}, ensure_ascii=True, separators=(',', ':')))
except Exception as exc:
    status, message = classify(exc)
    print(json.dumps({'ok': False, 'status': status, 'message': message}, separators=(',', ':')))
""";
}
