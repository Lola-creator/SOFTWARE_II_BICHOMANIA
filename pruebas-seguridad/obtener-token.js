const USUARIOS = {
  cliente: { ruta: "/login/user", correo: "cliente@gmail.com", password: "Cliente123" },
  empleado: { ruta: "/login/employee", correo: "admin@bichomania.com", password: "Admin1234" },
};

async function obtenerToken(rol, base = process.env.URL_API || "http://localhost:3001") {
  const usuario = USUARIOS[rol];
  if (!usuario) throw new Error(`Rol desconocido "${rol}" (usa cliente o empleado)`);
  const respuesta = await fetch(base + usuario.ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo: usuario.correo, password: usuario.password }),
  });
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || !cuerpo.token) throw new Error(`Login de ${rol} falló (${respuesta.status}): ${JSON.stringify(cuerpo)}`);
  return cuerpo.token;
}

if (require.main === module) {
  obtenerToken(process.argv[2])
    .then((token) => process.stdout.write(token))
    .catch((error) => { console.error(error.message); process.exitCode = 1; });
}

module.exports = { obtenerToken };
