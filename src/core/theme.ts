export function aplicarTemaLoja(corDestaque: string) {
  document.documentElement.style.setProperty('--cor-destaque', corDestaque || '#E94D7C');
}
