import { useEffect } from 'react'
import { useRouter } from 'next/router'

/** Legacy URL — share /buckle-up instead. */
export default function BaylineLeasingRedirect() {
  const router = useRouter()
  useEffect(() => {
    const q = router.asPath.includes('?') ? router.asPath.slice(router.asPath.indexOf('?')) : ''
    router.replace(`/colfax-auto-leasing${q}`)
  }, [router])
  return null
}
