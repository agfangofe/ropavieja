// Para que lo que se toca (y no es un botón) también se pueda activar con teclado o lector de pantalla
export const tecla = fn => e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() }
}
