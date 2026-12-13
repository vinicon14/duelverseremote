"""Live RLS regression; uses two temporary CLI test sessions, never real accounts.

Run from the project root:
python3 tests/security_selected_reads.py OWNER_SESSION OTHER_SESSION
All created room data is removed in finally. No tokens or response data are logged.
"""
import json
import sys
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError


def run():
    env = {}
    for line in Path('.env').read_text().splitlines():
        if '=' in line and not line.startswith('#'):
            key, value = line.split('=', 1)
            env[key] = value.strip().strip('"').strip("'")
    base = env['VITE_SUPABASE_URL']
    key = env['VITE_SUPABASE_PUBLISHABLE_KEY']
    owner = json.loads(Path(sys.argv[1]).read_text())['session']
    other = json.loads(Path(sys.argv[2]).read_text())['session']
    assert owner['user']['id'] != other['user']['id'], 'Requires two test accounts'

    def call(path, session=None, method='GET', data=None):
        token = session['access_token'] if session else key
        request = Request(base + '/rest/v1/' + path, method=method,
                          data=json.dumps(data).encode() if data is not None else None,
                          headers={'apikey': key, 'Authorization': 'Bearer ' + token,
                                   'Content-Type': 'application/json',
                                   'Prefer': 'return=representation'})
        try:
            with urlopen(request, timeout=30) as response:
                body = response.read()
                return response.status, json.loads(body) if body else None
        except HTTPError as error:
            return error.code, None

    for table in ('tournament_matches', 'judges', 'live_duels'):
        status, rows = call(table + '?select=id&limit=1')
        assert (status == 200 and rows == []) or status in (401, 403), 'Anonymous read denied: ' + table
    print('PASS: anonymous reads denied for all three tables')

    status, rows = call('judges?select=id', other)
    assert status == 200 and rows == [], 'Ordinary test player must not read internal judges'
    print('PASS: ordinary player cannot read internal judges')

    status, rows = call('tournament_matches?select=id,tournament_id&limit=20', other)
    assert status == 200, 'Signed-in bracket query remains available'
    for row in rows:
        status, parent = call('tournaments?select=id&id=eq.' + row['tournament_id'], other)
        assert status == 200 and len(parent) == 1, 'Visible match requires visible tournament'
    print('PASS: signed-in tournament bracket query remains available')

    room_id = None
    try:
        status, rows = call('live_duels', owner, 'POST', {
            'creator_id': owner['user']['id'], 'room_name': 'Temporary security regression',
            'is_private': True, 'password': 'temporary-regression-password',
            'is_ranked': False, 'bet_amount': 0, 'tcg_type': 'yugioh',
            'status': 'waiting', 'duel_mode': 'digital', 'server_format': 'master_duel'})
        assert status == 201 and len(rows) == 1, 'Private room creation must succeed'
        room_id = rows[0]['id']
        assert rows[0]['password'] is None, 'Insert response must never expose password'
        status, rows = call('live_duels?select=id,password&id=eq.' + room_id, other)
        assert status == 200 and len(rows) == 1 and rows[0]['password'] is None, 'Active room discoverable without password'
        status, secrets = call('duel_room_secrets?select=password&duel_id=eq.' + room_id, other)
        # This table has default SELECT grants, but RLS has no policies:
        # PostgreSQL denies all rows with an empty result, not necessarily HTTP 403.
        assert (status == 200 and secrets == []) or status in (401, 403), 'Secret rows must not be readable'
        for password, expected in [('wrong-password', False), ('temporary-regression-password', True)]:
            status, valid = call('rpc/verify_duel_room_password', other, 'POST', {
                'p_duel_id': room_id, 'p_password': password})
            assert status == 200 and valid is expected, 'Server-side password validation'
        print('PASS: private creation, discovery, password secrecy and validation')

        status, rows = call('live_duels?id=eq.' + room_id, owner, 'PATCH', {'status': 'finished'})
        assert status == 200 and len(rows) == 1, 'Owner can finalize private room'
        status, rows = call('live_duels?select=id&id=eq.' + room_id, other)
        assert status == 200 and rows == [], 'Unrelated player must not read finished private room'
        status, rows = call('live_duels?select=id&id=eq.' + room_id, owner)
        assert status == 200 and len(rows) == 1, 'Owner retains finished private room access'
        print('PASS: finished private room hidden from unrelated player, accessible to owner')
    finally:
        if room_id:
            status, _ = call('live_duels?id=eq.' + room_id, owner, 'DELETE')
            assert status in (200, 204), 'Test room cleanup must succeed'


if __name__ == '__main__':
    run()