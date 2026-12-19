document.getElementById('openVista').addEventListener('click', () => {
  localStorage.removeItem('betterTab.layout');
  location.replace('vista/newtab.html');
});
