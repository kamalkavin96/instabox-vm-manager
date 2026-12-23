package com.kamalkavin96.backend.oracle.docker;

final class OracleDockerFilesystemScripts {
    private OracleDockerFilesystemScripts() {}
    static final String CONTAINER =
        "set -eu\n" +
        "export LC_ALL=C\n" +
        "action=$1; p=$2; dest=$3; count=$4; overwrite=$5\n" +
        "case \"$action\" in\n" +
        " list)\n" +
        "  [ -d \"$p\" ] || { echo 'Not a directory' >&2; exit 2; }\n" +
        "  [ -r \"$p\" ] && [ -x \"$p\" ] || { echo 'Directory not readable' >&2; exit 2; }\n" +
        "  n=0; truncated=0\n" +
        "  printf 'CMFS1\\000'\n" +
        "  # Includes hidden names, not . or ...; no filename expansion outside the directory.\n" +
        "  for f in \"${p%/}\"/* \"${p%/}\"/.[!.]* \"${p%/}\"/..?*; do\n" +
        "   [ -e \"$f\" ] || [ -L \"$f\" ] || continue\n" +
        "   if [ \"$n\" -ge \"$count\" ]; then truncated=1; break; fi\n" +
        "   if [ -L \"$f\" ]; then type=link\n" +
        "   elif [ -d \"$f\" ]; then type=dir\n" +
        "   elif [ -f \"$f\" ]; then type=file\n" +
        "   else type=other; fi\n" +
        "   if meta=$(stat -c '%s %Y %a' \"$f\" 2>/dev/null); then\n" +
        "     set -- $meta\n" +
        "     [ \"$#\" -eq 3 ] || continue\n" +
        "     printf 'E\\000%s\\000%s\\000%s\\000%s\\000%s\\000' \"${f##*/}\" \"$type\" \"$1\" \"$2\" \"$3\"\n" +
        "     n=$((n+1))\n" +
        "   fi\n" +
        "  done\n" +
        "  printf 'Z\\000%s\\000' \"$truncated\"\n" +
        "  ;;\n" +
        " read)\n" +
        "  [ -f \"$p\" ] && [ ! -L \"$p\" ] || { echo 'Select a regular file, not a symbolic link or device' >&2; exit 2; }\n" +
        "  head -c \"$count\" \"$p\"\n" +
        "  ;;\n" +
        " write)\n" +
        "  [ ! -L \"$p\" ] || { echo 'Symbolic link writes are not supported' >&2; exit 2; }\n" +
        "  parent=${p%/*}; [ -n \"$parent\" ] || parent=/\n" +
        "  [ -d \"$parent\" ] || { echo 'Parent directory does not exist' >&2; exit 2; }\n" +
        "  if [ -e \"$p\" ]; then\n" +
        "    [ -f \"$p\" ] && [ \"$overwrite\" = true ] || { echo 'Destination already exists' >&2; exit 2; }\n" +
        "    mode=$(stat -c '%a' \"$p\")\n" +
        "  else mode=644; fi\n" +
        "  tmp=$(mktemp \"${parent%/}/.cm-docker-upload.XXXXXX\")\n" +
        "  trap 'rm -f \"$tmp\"' EXIT\n" +
        "  trap 'exit 130' HUP INT TERM\n" +
        "  cat > \"$tmp\"\n" +
        "  [ \"$(wc -c < \"$tmp\" | tr -d '[:space:]')\" = \"$count\" ] || { echo 'Incomplete upload' >&2; exit 2; }\n" +
        "  # Strip special permission bits; preserve ordinary permission bits.\n" +
        "  chmod \"$(printf '%s' \"$mode\" | tail -c 3)\" \"$tmp\"\n" +
        "  if [ \"$overwrite\" = true ]; then\n" +
        "    [ ! -L \"$p\" ] && { [ ! -e \"$p\" ] || [ -f \"$p\" ]; } || { echo 'Unsafe destination' >&2; exit 2; }\n" +
        "    mv -fT \"$tmp\" \"$p\"\n" +
        "  else\n" +
        "    ln -T \"$tmp\" \"$p\"\n" +
        "  fi\n" +
        "  ;;\n" +
        " mkdir) mkdir \"$p\" ;;\n" +
        " rename)\n" +
        "  [ -e \"$p\" ] || [ -L \"$p\" ] || { echo 'Source does not exist' >&2; exit 2; }\n" +
        "  [ ! -e \"$dest\" ] && [ ! -L \"$dest\" ] || { echo 'Destination already exists' >&2; exit 2; }\n" +
        "  mv -nT \"$p\" \"$dest\"\n" +
        "  [ ! -e \"$p\" ] && [ ! -L \"$p\" ] || { echo 'Rename did not complete' >&2; exit 2; }\n" +
        "  ;;\n" +
        " delete)\n" +
        "  if [ -d \"$p\" ] && [ ! -L \"$p\" ]; then rmdir \"$p\"; else rm \"$p\"; fi\n" +
        "  ;;\n" +
        " *) exit 2 ;;\n" +
        "esac\n";
    static final String VOLUME =
        "# Executed only against a verified ordinary local Docker volume.\n" +
        "import os, sys, stat, secrets, ctypes, errno\n" +
        "root, action, path, dest, limit, overwrite = sys.argv[1:]\n" +
        "limit = int(limit)\n" +
        "flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC\n" +
        "def parts(p):\n" +
        "    if not p.startswith('/') or any(x in ('.','..') for x in p.split('/')):\n" +
        "        raise ValueError('Invalid path')\n" +
        "    return [x for x in p.split('/') if x]\n" +
        "def descend(base, names):\n" +
        "    fd = os.dup(base)\n" +
        "    try:\n" +
        "        for name in names:\n" +
        "            nxt = os.open(name, flags, dir_fd=fd)\n" +
        "            os.close(fd)\n" +
        "            fd = nxt\n" +
        "        return fd\n" +
        "    except BaseException:\n" +
        "        os.close(fd)\n" +
        "        raise\n" +
        "def parent(base, p):\n" +
        "    names = parts(p)\n" +
        "    if not names: raise ValueError('Volume root cannot be modified')\n" +
        "    return descend(base, names[:-1]), names[-1]\n" +
        "def field(v):\n" +
        "    sys.stdout.buffer.write(str(v).encode('utf-8') + b'\\0')\n" +
        "def record(*values):\n" +
        "    for v in values: field(v)\n" +
        "def kind(s):\n" +
        "    return 'dir' if stat.S_ISDIR(s) else 'file' if stat.S_ISREG(s) else 'link' if stat.S_ISLNK(s) else 'other'\n" +
        "def existing(fd,name):\n" +
        "    try: return os.stat(name,dir_fd=fd,follow_symlinks=False)\n" +
        "    except FileNotFoundError: return None\n" +
        "def rename_no_replace(fd, name, tofd, dst):\n" +
        "    libc = ctypes.CDLL(None, use_errno=True)\n" +
        "    fn = libc.renameat2\n" +
        "    fn.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]\n" +
        "    if fn(fd,os.fsencode(name),tofd,os.fsencode(dst),1) != 0:\n" +
        "        e=ctypes.get_errno()\n" +
        "        raise OSError(e,os.strerror(e))\n" +
        "def main():\n" +
        "    system = os.open('/',flags)\n" +
        "    try: base=descend(system,parts(root))\n" +
        "    finally: os.close(system)\n" +
        "    try:\n" +
        "        if action == 'list':\n" +
        "            fd=descend(base,parts(path))\n" +
        "            try:\n" +
        "                record('CMFS1')\n" +
        "                n=0; clipped=False\n" +
        "                with os.scandir(fd) as entries:\n" +
        "                    for entry in entries:\n" +
        "                        if n>=limit: clipped=True; break\n" +
        "                        try:\n" +
        "                            entry.name.encode('utf-8')\n" +
        "                            st=entry.stat(follow_symlinks=False)\n" +
        "                        except (UnicodeError,FileNotFoundError):\n" +
        "                            clipped=True; continue\n" +
        "                        record('E',entry.name,kind(st.st_mode),st.st_size,int(st.st_mtime),format(stat.S_IMODE(st.st_mode),'o'))\n" +
        "                        n+=1\n" +
        "                record('Z',int(clipped))\n" +
        "            finally: os.close(fd)\n" +
        "            return\n" +
        "        fd,name=parent(base,path)\n" +
        "        try:\n" +
        "            if action=='read':\n" +
        "                f=os.open(name,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=fd)\n" +
        "                try:\n" +
        "                    if not stat.S_ISREG(os.fstat(f).st_mode): raise ValueError('Not a regular file')\n" +
        "                    left=limit\n" +
        "                    while left:\n" +
        "                        data=os.read(f,min(left,65536))\n" +
        "                        if not data: break\n" +
        "                        sys.stdout.buffer.write(data); left-=len(data)\n" +
        "                finally: os.close(f)\n" +
        "            elif action=='mkdir':\n" +
        "                os.mkdir(name,0o755,dir_fd=fd)\n" +
        "                info=os.fstat(fd)\n" +
        "                os.chown(name,info.st_uid,info.st_gid,dir_fd=fd,follow_symlinks=False)\n" +
        "            elif action=='rename':\n" +
        "                tofd,dst=parent(base,dest)\n" +
        "                try: rename_no_replace(fd,name,tofd,dst)\n" +
        "                finally: os.close(tofd)\n" +
        "            elif action=='delete':\n" +
        "                st=os.stat(name,dir_fd=fd,follow_symlinks=False)\n" +
        "                if stat.S_ISDIR(st.st_mode): os.rmdir(name,dir_fd=fd)\n" +
        "                else: os.unlink(name,dir_fd=fd)\n" +
        "            elif action=='write':\n" +
        "                old=existing(fd,name)\n" +
        "                if old and (overwrite!='true' or not stat.S_ISREG(old.st_mode)):\n" +
        "                    raise ValueError('Destination exists or is not a regular file')\n" +
        "                temp='.cm-docker-upload.'+secrets.token_hex(12)\n" +
        "                f=os.open(temp,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600,dir_fd=fd)\n" +
        "                try:\n" +
        "                    remaining=limit\n" +
        "                    with os.fdopen(f,'wb') as stream:\n" +
        "                        f=None\n" +
        "                        while remaining:\n" +
        "                            data=sys.stdin.buffer.read(min(65536,remaining))\n" +
        "                            if not data: raise ValueError('Incomplete upload')\n" +
        "                            stream.write(data); remaining-=len(data)\n" +
        "                        if sys.stdin.buffer.read(1): raise ValueError('Upload size changed')\n" +
        "                        info=old or os.fstat(fd)\n" +
        "                        os.fchown(stream.fileno(),info.st_uid,info.st_gid)\n" +
        "                        os.fchmod(stream.fileno(),stat.S_IMODE(old.st_mode)&0o777 if old else 0o644)\n" +
        "                        stream.flush()\n" +
        "                        os.fsync(stream.fileno())\n" +
        "                    if overwrite=='true':\n" +
        "                        current=existing(fd,name)\n" +
        "                        if current and not stat.S_ISREG(current.st_mode): raise ValueError('Unsafe destination')\n" +
        "                        if old and (not current or (old.st_dev,old.st_ino)!=(current.st_dev,current.st_ino)):\n" +
        "                            raise ValueError('Destination changed; refresh before retrying')\n" +
        "                        if not old and current: raise ValueError('Destination appeared; refresh before retrying')\n" +
        "                        if old: os.replace(temp,name,src_dir_fd=fd,dst_dir_fd=fd)\n" +
        "                        else: rename_no_replace(fd,temp,fd,name)\n" +
        "                    else: rename_no_replace(fd,temp,fd,name)\n" +
        "                finally:\n" +
        "                    if f is not None: os.close(f)\n" +
        "                    try: os.unlink(temp,dir_fd=fd)\n" +
        "                    except FileNotFoundError: pass\n" +
        "            else: raise ValueError('Unsupported operation')\n" +
        "        finally: os.close(fd)\n" +
        "    finally: os.close(base)\n" +
        "try: main()\n" +
        "except (OSError,ValueError,AttributeError) as e:\n" +
        "    print(str(e), file=sys.stderr)\n" +
        "    sys.exit(2)\n";
}
