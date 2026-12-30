import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/400-italic.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/600-italic.css'
import '@fontsource/plus-jakarta-sans/700.css'
import '@fontsource/plus-jakarta-sans/700-italic.css'
import '@fontsource/plus-jakarta-sans/800.css'
import Gate from './Gate'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './style.css'
import App from './App'
import { boot } from './data/runtime'
import { Loading } from './components/ui/kit'
import { toast } from './data/store'
const query = new QueryClient({
  defaultOptions: {
    queries: { retry: false, networkMode: 'always', staleTime: Infinity, refetchOnWindowFocus: false },
  },
})
function Failed() {
  return (
    <main>
      <h1>DailyHub tidak bisa dimuat</h1>
      <p>Pastikan penyimpanan browser aktif dan masih tersedia ruang penyimpanan.</p>
      <button className="btn" onClick={() => location.reload()}>
        Muat ulang
      </button>
    </main>
  )
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <Failed /> : this.props.children
  }
}
const root = createRoot(document.getElementById('root')!)
root.render(<Loading />)
window.addEventListener('unhandledrejection', (event) => {
  event.preventDefault()
  toast(event.reason instanceof Error ? event.reason.message : 'Operasi gagal. Periksa koneksi.')
})
boot()
  .then(() =>
    root.render(
      <Boundary>
        <HashRouter>
          <QueryClientProvider client={query}>
            <Gate>
              <App />
            </Gate>
          </QueryClientProvider>
        </HashRouter>
      </Boundary>,
    ),
  )
  .catch((e) => {
    console.error(e)
    root.render(<Failed />)
  })
