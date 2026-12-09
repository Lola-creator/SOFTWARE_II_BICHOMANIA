const { ErrorValidacion } = require("../../../compartido/dominio/errores");

const LIMITE_POR_DEFECTO = 100;
const LIMITE_MAXIMO = 100;

const vacio = (valor) =>
  valor === undefined || valor === null || String(valor).trim() === "";

const enteroPositivo = (valor, nombre) => {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < 1) {
    throw new ErrorValidacion(
      `El parámetro ${nombre} debe ser un entero mayor que cero`,
    );
  }
  return numero;
};

class Paginacion {
  constructor(pagina, limite) {
    this.pagina = pagina;
    this.limite = limite;
    this.desplazamiento = (pagina - 1) * limite;
    Object.freeze(this);
  }

  static desde({ pagina, limite } = {}) {
    const numeroPagina = vacio(pagina) ? 1 : enteroPositivo(pagina, "pagina");
    const tamano = vacio(limite)
      ? LIMITE_POR_DEFECTO
      : enteroPositivo(limite, "limite");
    return new Paginacion(numeroPagina, Math.min(tamano, LIMITE_MAXIMO));
  }
}

Paginacion.LIMITE_POR_DEFECTO = LIMITE_POR_DEFECTO;
Paginacion.LIMITE_MAXIMO = LIMITE_MAXIMO;

module.exports = Paginacion;
