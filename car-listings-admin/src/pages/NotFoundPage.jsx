import { useEffect } from 'react'
import { Link } from 'react-router-dom'

function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found · Car Listings Admin'
  }, [])

  return (
    <>
      <h1>Page not found</h1>
      <p>Nothing lives at this address.</p>
      <Link to="/cars">Go to all cars</Link>
    </>
  )
}

export default NotFoundPage
