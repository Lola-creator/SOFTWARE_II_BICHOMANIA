import { BrowserRouter as Router, Routes, Route, useParams } from "react-router-dom";

import Header from "./layout/header/Header";
import Footer from "./layout/footer/footer";
import Home from "./paginas/home/Home";
import RequireAuth from "./rutas/RequireAuth";
import RequireEmpleado from "./rutas/RequireEmpleado";

import Login from "../modulos/identidad/ui/login/Login";
import Registro from "../modulos/identidad/ui/registro/Registro";
import Profile from "../modulos/identidad/ui/perfil/Perfil";

import Productos from "../modulos/catalogo/ui/productos/Productos";
import ProductoDetalles from "../modulos/catalogo/ui/detalles/Detalles";
import AgregarProducto from "../modulos/catalogo/ui/gestion-productos/AgregarProducto";
import EliminarProducto from "../modulos/catalogo/ui/gestion-productos/EliminarProducto";
import ModificarItem from "../modulos/catalogo/ui/clasificaciones/modificar-categorias";

import Carrito from "../modulos/carrito/ui/Carrito";
import Pedido from "../modulos/pedidos/ui/checkout/Pedido";
import Deuda from "../modulos/pedidos/ui/deudas/Deuda";

import Resena from "../modulos/resenas/ui/Resenas";
import Encuesta from "../modulos/encuestas/ui/gestion/Encuesta";
import ResponderEncuestas from "../modulos/encuestas/ui/responder/responder-encuestas";

function ResenasDeProducto() {
  const { id } = useParams();
  return <Resena idProducto={id} />;
}

function App() {
  return (
    <Router>
      <Header /> 
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login-user" element={<Login tipo="user" />} />
          <Route path="/login-employee" element={<Login tipo="employee" />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/productos/agregar" element={<RequireEmpleado><AgregarProducto /></RequireEmpleado>}/>
          <Route path="/profile" element={ <RequireAuth> <Profile /> </RequireAuth>} /> 
          <Route path="/encuestas" element={<RequireEmpleado><Encuesta /></RequireEmpleado>} /> {/* FIX-01 */}
          <Route path="/responder-encuestas" element={<RequireAuth><ResponderEncuestas /></RequireAuth>} /> {/* FIX-01 */}
          <Route path="/pedidos" element={<RequireAuth><Pedido /></RequireAuth>} /> {/* FIX-01 */}
          <Route path="/resenas/:id" element={<ResenasDeProducto />} />
          <Route path="/deudas" element={<RequireAuth><Deuda /></RequireAuth>} /> {/* FIX-01 */}
          <Route path="/productos/eliminar/:id" element={<RequireEmpleado><EliminarProducto /></RequireEmpleado>} /> {/* FIX-01 */}
          <Route path="/producto/:id" element={<ProductoDetalles />} />
          <Route path="/carrito" element={ <RequireAuth><Carrito/></RequireAuth>} /> 
          <Route path="/modificar_item" element={<RequireEmpleado><ModificarItem /></RequireEmpleado>} /> {/* FIX-01 */}
        </Routes>
      <Footer />
    </Router>
  );
}

export default App;
