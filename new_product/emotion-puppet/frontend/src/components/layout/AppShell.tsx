import { useState } from "react";

interface AppShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: "演示体验", href: "#/demo" },
  { label: "新建诊断", href: "#/projects/create" },
  { label: "我的项目", href: "#/projects" },
];

export default function AppShell({ children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-brand">
          <img src="/ui/大ui.png" alt="Emotion Puppet" style={{ width: 36, height: 36, objectFit: 'contain', flexShrink: 0 }} />
          <span className="brand-name">Emotion Puppet</span>
          <span className="brand-tagline">发布前视频情绪留存诊断</span>
        </div>
        <nav className="header-nav">
          {NAV_ITEMS.map((item) => (
            <a key={item.label} href={item.href} className="nav-item">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <button className="header-btn">设置</button>
        </div>
      </header>

      <div className="app-body">
        <aside className={`app-sidebar ${sidebarOpen ? "open" : "collapsed"}`}>
          <div className="sidebar-section">
            <h4 className="sidebar-section-title">快速导航</h4>
            {NAV_ITEMS.map((item) => (
              <a key={item.label} href={item.href} className="sidebar-item">
                {item.label}
              </a>
            ))}
          </div>
          <div className="sidebar-section">
            <h4 className="sidebar-section-title">最近项目</h4>
            <div className="sidebar-project">自律方法视频 v1</div>
            <div className="sidebar-project">产品种草视频</div>
          </div>
        </aside>

        <main className="app-main">
          {children}
        </main>
      </div>
    </div>
  );
}
