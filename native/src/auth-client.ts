// Loaded only by the account screen on supported web origins.
export {getApps, initializeApp} from 'firebase/app';
export {getAuth, setPersistence, browserSessionPersistence, onAuthStateChanged,
  createUserWithEmailAndPassword, updateProfile, sendEmailVerification,
  signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider,
  sendPasswordResetEmail, reload, signOut} from 'firebase/auth';
