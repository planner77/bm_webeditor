import type { ReactNode } from 'react'
import { BuildVersion } from './build-version'

export function Workspace({ navigation, actions, children }: {
  navigation?: ReactNode; actions?: ReactNode; children: ReactNode
}) {
  return <>
    <a className="skip" href="#workspace">본문으로 건너뛰기</a>
    <header className="topbar">
      <div className="frame topbar-content">
        <span className="wordmark">BM Web Editor</span>
        {navigation}
        <div className="workspace-actions">{actions}<BuildVersion /></div>
      </div>
    </header>
    <main id="workspace" tabIndex={-1} className="frame workspace">{children}</main>
  </>
}

export function StatusLine({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p className={error ? 'status error' : 'status'} role={error ? 'alert' : 'status'}>{children}</p>
}
