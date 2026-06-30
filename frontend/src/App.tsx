import { Routes, Route } from 'react-router-dom'
import Home  from './pages/Home'
import Docs  from './pages/Docs'
import About from './pages/About'

export default function App() {
  return (
    <Routes>
      <Route path="/"      element={<Home />}  />
      <Route path="/docs"  element={<Docs />}  />
      <Route path="/about" element={<About />} />
    </Routes>
  )
}
