import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, getAdditionalUserInfo, deleteUser, signOut, inMemoryPersistence, setPersistence } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, deleteDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

// Not secret: it only names the project. The database rules protect the data.
const app = initializeApp({
  apiKey: 'AIzaSyDeS7_HpftohSHMITBVpK8bqNdF7GNqx9Q',
  authDomain: 'slowmonsoon-mealprep.firebaseapp.com',
  projectId: 'slowmonsoon-mealprep',
  messagingSenderId: '482111678604',
  appId: '1:482111678604:web:985d7159bbba04dfb9b3a9',
});
const auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
const say = text => { $('say').textContent = text; };
const show = (...ids) => { for (const id of ['go', 'sure', 'no']) { $(id).hidden = !ids.includes(id); $(id).disabled = false; } };
const wait = () => { for (const id of ['go', 'sure', 'no']) $(id).disabled = true; };
const failed = e => {
  console.error(e);
  if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) say('Nothing was deleted. Sign in when you are ready.');
  else if (e.code === 'auth/popup-blocked') say('Your browser blocked the Google window. Allow it for this page and try again.');
  else say("That didn't work. Check your connection and try again, or write to us.");
};

$('go').onclick = async () => {
  wait();
  try {
    await setPersistence(auth, inMemoryPersistence);
    const result = await signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' }));
    if (getAdditionalUserInfo(result)?.isNewUser) {
      // Signing in here made an empty account, so take it away again.
      await deleteUser(result.user);
      say(`There is no Meal Prep account for ${result.user.email}. Try another Google account.`);
      return show('go');
    }
    say(`Delete the Meal Prep account of ${result.user.email}? This can't be undone.`);
    show('sure', 'no');
  } catch (e) { failed(e); show('go'); }
};

$('no').onclick = async () => {
  await signOut(auth);
  say('Nothing was deleted.');
  show('go');
};

$('sure').onclick = async () => {
  wait();
  try {
    const user = auth.currentUser, email = user.email;
    await deleteDoc(doc(db, 'users', user.uid));
    await deleteUser(user);
    say(`Deleted. The Meal Prep account of ${email} and everything saved in it are gone.`);
    show();
  } catch (e) {
    // After some minutes Google wants a new sign-in before it deletes.
    if (e.code === 'auth/requires-recent-login') { say('Please sign in once more to finish deleting.'); return show('go'); }
    failed(e); show('sure', 'no');
  }
};
