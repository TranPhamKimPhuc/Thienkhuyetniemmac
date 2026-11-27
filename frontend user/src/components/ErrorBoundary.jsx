import React from 'react'

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo)
    this.setState({ errorInfo })
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#1c1013',
            color: '#fff5f6',
            fontFamily: "'Noto Serif', serif",
            padding: '24px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              maxWidth: '680px',
              width: '100%',
              backgroundColor: 'rgba(54, 28, 34, 0.95)',
              border: '1px solid #cfa09a',
              borderRadius: '8px',
              padding: '32px',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: '14px',
                letterSpacing: '2px',
                color: '#fce2c4',
                marginBottom: '8px',
                textTransform: 'uppercase',
              }}
            >
              ✦ Thiên Khuyết Niệm Mặc · Khai Thị Lỗi ✦
            </div>

            <h1
              style={{
                fontSize: '22px',
                color: '#fffdf9',
                margin: '0 0 16px',
                fontWeight: '600',
              }}
            >
              Giao Diện Tạm Thời Bị Gián Đoạn
            </h1>

            <p
              style={{
                fontSize: '15px',
                color: '#fbe3e6',
                lineHeight: '1.6',
                marginBottom: '20px',
              }}
            >
              Hệ thống phát hiện lỗi trong quá trình hiển thị. Hãy thử làm mới trang hoặc kiểm tra chi tiết lỗi bên dưới.
            </p>

            <div
              style={{
                backgroundColor: 'rgba(28, 16, 19, 0.85)',
                border: '1px solid rgba(207, 160, 154, 0.3)',
                borderRadius: '4px',
                padding: '12px 16px',
                textAlign: 'left',
                maxHeight: '180px',
                overflowY: 'auto',
                fontSize: '13px',
                fontFamily: 'monospace',
                color: '#ffcdd2',
                marginBottom: '24px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {this.state.error?.toString() || 'Lỗi không xác định'}
            </div>

            <button
              type="button"
              onClick={this.handleReload}
              style={{
                padding: '10px 24px',
                fontSize: '15px',
                fontFamily: "'Noto Serif', serif",
                backgroundColor: '#854c55',
                color: '#fff',
                border: '1px solid #e9c59a',
                borderRadius: '4px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              ↻ Tải Lại Trang
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
