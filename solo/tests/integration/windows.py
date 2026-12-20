"""Optional WSL validation with private, throwaway Windows browser profiles."""
from lab import lab,folder,serve,image_id,sys,subprocess,V0
import base64
import re

def windows(source):
    encoded=base64.b64encode(source.encode('utf-16-le')).decode()
    result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-EncodedCommand',encoded],
                          timeout=90,capture_output=True)
    if result.returncode:
        raise RuntimeError('Windows client unavailable')
    return result.stdout.decode('ascii').strip()

def check(image):
    with lab() as root,serve(image,folder(root,'data')) as api:
        saved=api.call('create',title='Windows-V12',body='# Visible-V12\n\n**fixture**',parent=None,tags='private-marker')
        key=api.call('share',id=saved['id'],rev=1)['key']
        url=api.origin+'/#read='+key
        assert re.fullmatch(r'http://127\.0\.0\.1:\d+/#read=[a-zA-Z0-9_-]+',url)
        script=r"""
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$x86=[Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
$bin=@("$env:ProgramFiles\Google\Chrome\Application\chrome.exe","$x86\Microsoft\Edge\Application\msedge.exe")
foreach ($path in $bin) {
  $root=Join-Path ([IO.Path]::GetTempPath()) ('bm-v12-'+[guid]::NewGuid())
  [void][IO.Directory]::CreateDirectory($root)
  try {
    $params=@('--headless=new','--no-first-run','--no-default-browser-check','--disable-sync','--disable-background-networking',
      '--disable-extensions','--disable-component-update','--disable-gpu','--disable-breakpad',
      '--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"','--virtual-time-budget=6000',
      ('--user-data-dir="'+$root+'\profile"'),'--dump-dom','URL_PLACEHOLDER')
    $info=New-Object System.Diagnostics.ProcessStartInfo
    $info.FileName=$path
    $info.Arguments=$params -join ' '
    $info.UseShellExecute=$false
    $info.CreateNoWindow=$true
    $info.RedirectStandardOutput=$true
    $info.RedirectStandardError=$true
    $p=[Diagnostics.Process]::Start($info)
    $read=$p.StandardOutput.ReadToEndAsync()
    $err=$p.StandardError.ReadToEndAsync()
    if (-not $p.WaitForExit(30000)) { $p.Kill(); throw 'timeout' }
    if (-not $read.Wait(10000)) {throw 'output timeout'}
    $text=$read.Result
    $ver=(Get-Item -LiteralPath $path).VersionInfo.ProductVersion
    $pass=($p.ExitCode -eq 0 -and $text.Contains('<h1>Visible-V12</h1>') -and $text.Contains('<strong>fixture</strong>') -and $text.Contains('Windows-V12') -and -not $text.Contains('private-marker'))
    Write-Output ("{0} {1} validated={2}" -f ([IO.Path]::GetFileName($path)),$ver,$pass)
  } catch {
    Write-Output ('client-error '+$_.Exception.GetType().Name+' '+$_.InvocationInfo.ScriptLineNumber)
  } finally {
    Start-Sleep -Milliseconds 500
    for ($i=0; $i -lt 10; $i++) {
      if (-not (Test-Path -LiteralPath $root)) { break }
      try { Remove-Item -LiteralPath $root -Recurse -Force }
      catch { Start-Sleep -Milliseconds 500 }
    }
    if (Test-Path -LiteralPath $root) {throw 'cleanup'}
  }
}
""".replace('URL_PLACEHOLDER',url)
        result=windows(script)
        print(result,flush=True)
        assert result.count('validated=True')==2

if __name__=='__main__':
    for target in [V0,image_id(sys.argv[1])]:
        check(target)
    print('PASS V12 Windows Chrome + Edge headless guest DOM on both images')
