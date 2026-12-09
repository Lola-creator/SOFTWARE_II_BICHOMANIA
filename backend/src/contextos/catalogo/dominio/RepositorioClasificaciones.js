const { exigirImplementacion } = require("../../../compartido/dominio/contratos");

class RepositorioClasificaciones {
    async listar(tipo) { exigirImplementacion("listar"); }         
    async agregar(clasificacion) { exigirImplementacion("agregar"); } 
    async eliminar(tipo, id) { exigirImplementacion("eliminar"); }  
    async estaEnUso(tipo, id) { exigirImplementacion("estaEnUso"); } 
}

module.exports = RepositorioClasificaciones;
