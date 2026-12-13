import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Profile } from './types'

interface Ctx {
  session: Session | null
  profile: Profile | null
  loading: boolean
  favorites: Set<string>
  toggleFavorite: (propertyId: string) => Promise<boolean>
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}
const AuthCtx = createContext<Ctx>(null as unknown as Ctx)
export const useAuth = () => useContext(AuthCtx)

export const homeFor = (role?: string) =>
  role === 'admin' ? '/admin' : role === 'landlord' ? '/landlord' : role === 'student' ? '/student' : '/'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) { setProfile(null); setFavorites(new Set()); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
    setProfile((data as Profile) ?? null)
    if (data?.role === 'student') {
      const { data: fav } = await supabase.from('favorites').select('property_id')
      setFavorites(new Set((fav ?? []).map((f: any) => f.property_id)))
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session?.user.id)
      setLoading(false)
    }).catch(() => setLoading(false))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setTimeout(() => loadProfile(s?.user.id), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const toggleFavorite = async (propertyId: string) => {
    if (!session || profile?.role !== 'student') return false
    const has = favorites.has(propertyId)
    const next = new Set(favorites)
    if (has) { next.delete(propertyId); await supabase.from('favorites').delete().eq('property_id', propertyId) }
    else { next.add(propertyId); await supabase.from('favorites').insert({ student_id: session.user.id, property_id: propertyId }) }
    setFavorites(next)
    return true
  }

  return (
    <AuthCtx.Provider value={{
      session, profile, loading, favorites, toggleFavorite,
      refreshProfile: () => loadProfile(session?.user.id),
      signOut: async () => { await supabase.auth.signOut(); setProfile(null) },
    }}>
      {children}
    </AuthCtx.Provider>
  )
}
