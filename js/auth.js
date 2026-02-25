// === Firebase Auth ===

const Auth = {
  currentUser: null,
  onAuthChangeCallbacks: [],

  init() {
    const signInBtn = document.getElementById('sign-in-btn');
    const signOutBtn = document.getElementById('sign-out-btn');

    signInBtn.addEventListener('click', () => this.signIn());
    signOutBtn.addEventListener('click', () => this.signOut());

    firebase.auth().onAuthStateChanged((user) => {
      this.currentUser = user;
      this._updateUI(user);
      this.onAuthChangeCallbacks.forEach(cb => cb(user));
    });
  },

  onAuthChange(callback) {
    this.onAuthChangeCallbacks.push(callback);
  },

  async signIn() {
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
      await firebase.auth().signInWithPopup(provider);
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        console.error('Sign in error:', err);
        App.toast('Sign in failed', 'error');
      }
    }
  },

  async signOut() {
    try {
      await firebase.auth().signOut();
    } catch (err) {
      console.error('Sign out error:', err);
    }
  },

  _updateUI(user) {
    const signInBtn = document.getElementById('sign-in-btn');
    const userInfo = document.getElementById('user-info');
    const userName = document.getElementById('user-name');

    if (user) {
      signInBtn.hidden = true;
      userInfo.classList.add('visible');
      userName.textContent = user.displayName?.split(' ')[0] || 'User';
    } else {
      signInBtn.hidden = false;
      userInfo.classList.remove('visible');
    }
  },
};
