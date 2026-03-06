const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));


// ================= CONEXIÓN DINÁMICA =================
function crearConexion(usuario, password){
    return new Pool({
        user: usuario,
        host: "localhost",
        database: "wifi_cdmx_db",
        password: password,
        port: 5432,
    });
}


// ================= LOGIN =================
app.post("/login", async (req, res) => {

    const { usuario, password } = req.body;

    try{

        const testPool = crearConexion(usuario, password);
        await testPool.query("SELECT 1");
        await testPool.end();

        let rol = "invitado";

        if(usuario === "admin1") rol = "admin1";
        else if(usuario === "admin2") rol = "admin2";
        else if(usuario === "usuario1") rol = "usuario1";
        else if(usuario === "invitado") rol = "invitado";

        res.json({
            success:true,
            usuario:usuario,
            rol:rol
        });

    }catch(error){

        res.status(401).json({
            success:false,
            mensaje:"Credenciales incorrectas"
        });

    }

});


// ================= MIDDLEWARE =================
function verificarSesion(req,res,next){

    const usuario = req.headers.usuario;
    const password = req.headers.password;

    if(!usuario || !password){

        return res.status(401).json({
            error:"No autenticado"
        });

    }

    req.pool = crearConexion(usuario,password);
    next();
}


// ================= SELECT =================
app.get("/api/datos", verificarSesion, async (req,res)=>{

    try{

        const pagina = parseInt(req.query.pagina) || 1;
        const limite = 10;
        const offset = (pagina-1)*limite;

        const busqueda = req.query.alcaldia || "";

        const result = await req.pool.query(

        `SELECT *
         FROM puntos_wifi
         WHERE alcaldia ILIKE $1
         ORDER BY id
         LIMIT $2 OFFSET $3`,

        [`%${busqueda}%`, limite, offset]

        );

        res.json(result.rows);

    }catch(error){

        res.status(403).json({
            error:"Sin permisos para SELECT"
        });

    }finally{
        await req.pool.end();
    }

});


// ================= INSERT =================
app.post("/api/datos", verificarSesion, async (req,res)=>{

    const { id, programa, latitud, longitud, alcaldia } = req.body;

    try{

        // ✅ VALIDAR QUE EL ID EXISTA
        if(!id){
            return res.status(400).json({
                error:"El campo ID es obligatorio"
            });
        }

        await req.pool.query(

        `INSERT INTO puntos_wifi
        (id, programa, latitud, longitud, alcaldia)
        VALUES ($1,$2,$3,$4,$5)`,

        [id, programa, latitud, longitud, alcaldia]

        );

        res.json({
            mensaje:"Registro insertado correctamente"
        });

    }catch(error){

        console.log(error);

        res.status(403).json({
            error:"Sin permisos para INSERT o ID duplicado"
        });

    }finally{
        await req.pool.end();
    }

});


// ================= UPDATE =================
app.put("/api/datos/:id", verificarSesion, async (req,res)=>{

    const idParam = req.params.id;

    const { programa, latitud, longitud, alcaldia } = req.body;

    try{

        await req.pool.query(

        `UPDATE puntos_wifi
         SET programa=$1,
             latitud=$2,
             longitud=$3,
             alcaldia=$4
         WHERE id=$5`,

        [programa, latitud, longitud, alcaldia, idParam]

        );

        res.json({
            mensaje:"Registro actualizado"
        });

    }catch(error){

        res.status(403).json({
            error:"Sin permisos para UPDATE"
        });

    }finally{
        await req.pool.end();
    }

});


// ================= DELETE =================
app.delete("/api/datos/:id", verificarSesion, async (req,res)=>{

    const id = req.params.id;

    try{

        await req.pool.query(
        "DELETE FROM puntos_wifi WHERE id=$1",
        [id]
        );

        res.json({
            mensaje:"Registro eliminado"
        });

    }catch(error){

        res.status(403).json({
            error:"Sin permisos para DELETE"
        });

    }finally{
        await req.pool.end();
    }

});


// ================= SERVIDOR =================
app.listen(PORT, ()=>{

console.log(`Servidor corriendo en http://localhost:${PORT}`);

});