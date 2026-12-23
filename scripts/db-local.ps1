param(
  [ValidateSet("start", "stop", "status", "restart")]
  [string]$Action = "start"
)

$PgBin = "D:\PostgreSQL\16-portable\pgsql\bin"
$PgData = "D:\Tripistry\.pgdata"
$PgLog = "$PgData\postgres.log"

if (!(Test-Path "$PgBin\pg_ctl.exe")) {
  Write-Error "PostgreSQL binaries not found at $PgBin"
  exit 1
}

switch ($Action) {
  "start" {
    & "$PgBin\pg_ctl.exe" -D $PgData -l $PgLog -o "-p 5433 -k D:\tmp" start
  }
  "stop" {
    & "$PgBin\pg_ctl.exe" -D $PgData stop
  }
  "restart" {
    & "$PgBin\pg_ctl.exe" -D $PgData -l $PgLog -o "-p 5433 -k D:\tmp" restart
  }
  "status" {
    & "$PgBin\pg_ctl.exe" -D $PgData status
  }
}
