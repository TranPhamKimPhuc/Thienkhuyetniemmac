import { useState } from 'react'
import CoTrangHero from './components/CoTrangHero'
import BottomNav from './components/BottomNav'
import HoSoSection from './components/HoSoSection'
import ActivityHistorySection from './components/ActivityHistorySection'
import AccountGrantSection from './components/AccountGrantSection'
import AnnouncementPostSection from './components/AnnouncementPostSection'
import TreasuryManageSection from './components/TreasuryManageSection'
import { recordAdminActivity, formatActivityDateTime } from './services/activityLog'
import { getAdminAuthToken, setAdminAuthToken } from './services/api'
import './App.css'

const ADMIN_SESSION_KEY = 'hsqlq_admin_session'

function readSavedSession() {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY)
    const token = getAdminAuthToken()
    if (!raw || !token) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function App() {
  // 'intro' -> 'ready' (mounts main-site underneath lowered curtain) -> 'done' (curtain lifted & unmounted)
  const [stage, setStage] = useState('intro')
  const [currentAdmin, setCurrentAdmin] = useState(() => readSavedSession())
  const [activeTab, setActiveTab] = useState('cap-tai-khoan:dang-ky-tai-khoan')
  const [logRefreshTick, setLogRefreshTick] = useState(0)

  // Khi bắt đầu vào trang nền chính của Admin và đăng nhập thành công
  const handleAdminLoginSuccess = async (sessionUser) => {
    setCurrentAdmin(sessionUser)
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionUser))
    } catch {
      // ignore storage errors
    }

    const { fullStr } = formatActivityDateTime(sessionUser.loginAt)
    await recordAdminActivity({
      user: sessionUser,
      actionType: 'Đăng nhập & Đăng xuất',
      actionDetail: `Đăng nhập hệ thống với tư cách ${sessionUser.roleTitle} (Tài khoản: ${sessionUser.username}) vào lúc ${fullStr}`,
    })
    setLogRefreshTick((t) => t + 1)
  }

  // Chuyển mục trên thanh Navbar (không ghi log chuyển tab; chỉ ghi các hoạt động quan trọng)
  const handleTabChange = (nextTabId) => {
    setActiveTab(nextTabId)
  }

  // Nút Đăng xuất duy nhất (không có hộp đang đăng nhập / không đổi tài khoản)
  const handleLogout = async () => {
    if (currentAdmin) {
      const { fullStr } = formatActivityDateTime(new Date().toISOString())
      await recordAdminActivity({
        user: currentAdmin,
        actionType: 'Đăng nhập & Đăng xuất',
        actionDetail: `${currentAdmin.roleTitle} (Tài khoản: ${currentAdmin.username}) đã đăng xuất khỏi hệ thống vào lúc ${fullStr}`,
      })
    }
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY)
    } catch {
      // ignore
    }
    setAdminAuthToken('')
    setCurrentAdmin(null)
  }

  const [mainId, subId] = (activeTab || 'cap-tai-khoan:dang-ky-tai-khoan').split(':')

  return (
    <>
      {stage !== 'intro' && (
        <main className="main-site">
          {/* Nếu chưa đăng nhập: Khi bắt đầu vào trang nền chính của Admin sẽ hiển thị màn hình Đăng nhập tài khoản */}
          {!currentAdmin ? (
            <section className="guscroll-stage guscroll-stage--login" aria-live="polite">
              <div className="guscroll-open-content" key="admin-login-gate">
                <HoSoSection onLoginSuccess={handleAdminLoginSuccess} />
              </div>
            </section>
          ) : (
            <>
              {/* Thanh Navbar cuộn chiếu của Quản Trị Viên ở trên */}
              <BottomNav activeTab={activeTab} onChangeTab={handleTabChange} />

              {/* Chỉ hiển thị duy nhất nút Đăng xuất gọn nhẹ */}
              <button
                type="button"
                className="admin-logout-only-btn"
                onClick={handleLogout}
              >
                Đăng xuất
              </button>

              {/* Vùng nội dung bên dưới Navbar của trang Admin */}
              <section className="guscroll-stage" aria-live="polite">
                {mainId === 'cap-tai-khoan' && (
                  <div className="guscroll-open-content" key={`cap-tai-khoan-${subId || 'dang-ky-tai-khoan'}`}>
                    <AccountGrantSection
                      currentAdmin={currentAdmin}
                      activeBranch={subId || 'dang-ky-tai-khoan'}
                      onChangeBranch={(branch) => setActiveTab(`cap-tai-khoan:${branch}`)}
                      onActivityLogged={() => setLogRefreshTick((t) => t + 1)}
                    />
                  </div>
                )}

                {mainId === 'lich-su-hoat-dong' && (
                  <div className="guscroll-open-content" key="lich-su-hoat-dong-view">
                    <ActivityHistorySection
                      currentAdmin={currentAdmin}
                      refreshSignal={logRefreshTick}
                    />
                  </div>
                )}

                {mainId === 'dang-bai-thong-bao' && (
                  <div className="guscroll-open-content" key="dang-bai-thong-bao-view">
                    <AnnouncementPostSection
                      currentAdmin={currentAdmin}
                      onActivityLogged={() => setLogRefreshTick((t) => t + 1)}
                    />
                  </div>
                )}

                {mainId === 'quan-ly-ngan-kho' && (
                  <div className="guscroll-open-content" key={`quan-ly-ngan-kho-${subId || 'chuyen-thu-tien'}`}>
                    <TreasuryManageSection
                      currentAdmin={currentAdmin}
                      activeBranch={subId || 'chuyen-thu-tien'}
                      onChangeBranch={(branch) => setActiveTab(`quan-ly-ngan-kho:${branch}`)}
                      onActivityLogged={() => setLogRefreshTick((t) => t + 1)}
                    />
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      )}

      {stage !== 'done' && (
        <CoTrangHero
          onReady={() => setStage('ready')}
          onDone={() => setStage('done')}
        />
      )}
    </>
  )
}

export default App
