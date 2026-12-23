#!/bin/bash
# يشغل قاعدة مؤقتة ويجرب supabase/schema.sql عليها
set -e; B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d); H=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); cp "$H"/supabase/*.sql "$T"; chmod -R a+rX "$T"; chown postgres "$D"; R="runuser -u postgres --"
trap '$R $B/pg_ctl -D $D/d -m immediate stop >/dev/null 2>&1; rm -rf $D $T' EXIT
$R $B/initdb -D $D/d -A trust -E UTF8 --locale=C.UTF-8 >/dev/null; $R $B/pg_ctl -D $D/d -o "-k $D -h ''" -l $D/log -w start >/dev/null; $R $B/psql -q -h $D -d postgres -f $T/test.sql 2>&1 | grep -v '^ *$\|^(1 row)\|^-*$\|^ ok *$\|set_role\|push_on\|^ plan'
