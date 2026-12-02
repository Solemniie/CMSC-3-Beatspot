/* Lets any module ask "please redraw the current page" without importing the router
   (which would create a circular import). router.js registers the real function. */

let renderer = () => {};

export const setRenderer = (fn) => { renderer = fn; };
export const rerender = () => renderer();
