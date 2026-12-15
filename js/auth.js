/**
 * InThisWorld — Auth Module
 */
const ITWAuth = {

  /**
   * Demo account: no sign-in needed
   */
  async loginDemo() {
    const demo = ITW_CONFIG.defaultDemo;
    const user = ITWStorage.getUserByUsername(demo.username) ||
      ITWStorage.createUser({ displayName: demo.displayName, username: demo.username, email: demo.email, isAdmin: false });
    ITWStorage.setCurrentUser(user.username);
    return user;
  },

  logout() {
    ITWStorage.clearCurrentUser();
    AIULogin.signOut();
  },

  isLoggedIn() {
    return ITWStorage.getCurrentUser() !== null;
  },

  getCurrentUser() {
    return ITWStorage.getCurrentUser();
  },

  isAdmin() {
    return this.getCurrentUser()?.isAdmin === true;
  },

  // Convenience wrapper — games call this
  submitScore(gameId, gameName, score, extra = {}) {
    return ITWStorage.submitScore(gameId, gameName, score, extra);
  }
};

window.ITWAuth = ITWAuth;
