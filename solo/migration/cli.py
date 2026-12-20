"""No raw SQLite errors, content, keys, paths or individual hashes on stdout."""
import argparse
import json
import os
import sqlite3
import time

from engine import execute, OPS
from files import Blocked


class Parser(argparse.ArgumentParser):
    def error(self, message):
        raise Blocked('ARGUMENT', 2)


def main():
    os.umask(0o077)
    start = time.monotonic()
    parser = Parser(allow_abbrev=False)
    parser.add_argument('operation', choices=OPS)
    parser.add_argument('--job-dir', required=True)
    parser.add_argument('--source')
    parser.add_argument('--target')
    parser.add_argument('--check', choices=('candidate','before','after'))
    parser.add_argument('--rollback', choices=('before','after'))
    try:
        args = parser.parse_args()
        result = execute(args.operation, args.job_dir, args.source, args.target, recovery=args.rollback, check=args.check)
        code = 0
    except Blocked as exc:
        result, code = {'error': exc.reason}, exc.code
    except (sqlite3.Error, OSError) as exc:
        result, code = {'error': getattr(exc, 'sqlite_errorname', 'IO_OR_LOCK')}, 4
    except Exception:
        result, code = {'error': 'INVALID_JOB'}, 3
    print(json.dumps(dict(result, exit=code, elapsedMs=round(1000*(time.monotonic()-start)))))
    return code


if __name__ == '__main__':
    raise SystemExit(main())
