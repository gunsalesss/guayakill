import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

const env = import.meta.env

/** Sense configuració de Firebase, l'app fa servir l'emulador local (mode demo). */
export const isDemo = env.VITE_DEMO === '1' || !env.VITE_FIREBASE_API_KEY

const config = isDemo
  ? { apiKey: 'demo-key', projectId: 'demo-guayakill', authDomain: 'demo-guayakill.firebaseapp.com' }
  : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    }

export const app = initializeApp(config)
export const auth = getAuth(app)
export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: isDemo
    ? memoryLocalCache()
    : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

if (isDemo) {
  // location.hostname permet provar-ho des del mòbil a la mateixa xarxa
  const host = location.hostname
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true })
  connectFirestoreEmulator(db, host, 8085)
}

export const googleClientId: string | undefined = env.VITE_GOOGLE_CLIENT_ID || undefined
