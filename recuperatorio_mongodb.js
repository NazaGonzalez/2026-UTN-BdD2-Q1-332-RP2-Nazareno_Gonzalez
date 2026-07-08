//======================================================
// PARCIAL MONGODB
// Alumno: Nazareno Gonzalez
// Legajo: 114577
// Base: gonzalez_114577
//======================================================

const { MongoClient } = require("mongodb");
const fs = require("fs");

const uriLectura = "mongodb+srv://lectura:lectura@lectura.k0ihs9e.mongodb.net/?appName=Lectura";
const uriEscritura = "mongodb://localhost:27017/RECU332";

const clienteLectura = new MongoClient(uriLectura);
const clienteEscritura = new MongoClient(uriEscritura);

async function main() {

    try {

        await clienteLectura.connect();
        await clienteEscritura.connect();

        const dbLectura = clienteLectura.db("sample_supplies");
        const dbEscritura = clienteEscritura.db("gonzalez_114577");

        const ventasOrigen = dbLectura.collection("sales");
        const ventasDestino = dbEscritura.collection("ventas_rr");

        // Limpiar colecciones            
        await dbEscritura.collection("ventas_rr").deleteMany({});
        await dbEscritura.collection("facturas_uu").deleteMany({});
        await dbEscritura.collection("sucursales_um").deleteMany({});
        await dbEscritura.collection("clientes_mm").deleteMany({});
        await dbEscritura.collection("promociones_mm").deleteMany({});

        const ventas = await ventasOrigen.find({}).limit(80).toArray();
        const ventasProcesadas = ventas.map(v => ({...v, fecha_importacion: new Date()}));

        await ventasDestino.insertMany(ventasProcesadas);

        // Mi venta
        const miVenta = {_id: "42360201", saleDate: new Date("2000-01-16"), storeLocation: "Buenos Aires", customer: {
                gender: "M",
                age: 26,
                email: "gnazareno30@yahoo.com",
                satisfaction: 5
            },        
            purchaseMethod: "Online",        
            couponUsed: true,        
            items: [
                {
                    name: "Notebook",
                    price: 1500,
                    quantity: 1
                },
                {
                    name: "Mouse",
                    price: 500,
                    quantity: 2
                }
            ],        
            fecha_importacion: new Date()        
        };

        await ventasDestino.insertOne(miVenta);

//      PARTE 2A
//      Uno a Uno
        const facturas = dbEscritura.collection("facturas_uu");
        const ventasFacturas = await ventasDestino.find({}).limit(10).toArray();

        const facturasInsertar = ventasFacturas.map((venta, i) => ({numeroFactura:1000 + i, fechaFactura:new Date(), total:2500 + (i * 500), venta_id:venta._id}));

        await facturas.insertMany(facturasInsertar);

//      PARTE 2B
//      Uno a Muchos
        const sucursales = dbEscritura.collection("sucursales_um");            
        const ventasSucursal = await ventasDestino.find({}).limit(20).toArray();

        const nombres = ["Sucursal Norte", "Sucursal Sur", "Sucursal Este", "Sucursal Oeste", "Sucursal Centro"];
        const ciudades = ["Buenos Aires", "Córdoba", "Rosario", "Mendoza", "La Plata"];
            
        const sucursalesInsertar = [];

        for (let i = 0; i < 5; i++) {
            let sucursal = {        
                nombre: nombres[i],
                ciudad: ciudades[i],
                ventas: []        
            };        
            for (let j = 0; j < 4; j++) {        
                let indice = (i * 4) + j;        
                let totalVenta = 0;        
                ventasSucursal[indice].items.forEach(item => {        
                    totalVenta += item.price * item.quantity;        
                });        
                sucursal.ventas.push({        
                    venta_id: ventasSucursal[indice]._id,
                    fecha: ventasSucursal[indice].saleDate,
                    total: totalVenta        
                });        
            }        
            sucursalesInsertar.push(sucursal);        
        }

        await sucursales.insertMany(sucursalesInsertar);

//      PARTE 2C
//      Muchos a Muchos
        //======================================
// PARTE 2C
// Modelo Muchos a Muchos
//======================================

        const clientesMM = dbEscritura.collection("clientes_mm");
        const promocionesMM = dbEscritura.collection("promociones_mm");

        const promociones = [        
            {_id: "P1", nombre: "Black Friday", cliente_ids: ["C1", "C2", "C3"]},        
            {_id: "P2", nombre: "Cyber Monday", cliente_ids: ["C1", "C4"]},        
            {_id: "P3", nombre: "2x1", cliente_ids: ["C2", "C5"]},
            {_id: "P4", nombre: "Navidad", cliente_ids: ["C3", "C6"]},        
            {_id: "P5", nombre: "Verano", cliente_ids: ["C1", "C5", "C6"]}        
        ];

        const clientes = [        
            {_id: "C1", nombre: "Juan", promocion_ids: ["P1", "P2", "P5"]},
            {_id: "C2", nombre: "Ana", promocion_ids: ["P1", "P3"]},        
            {_id: "C3", nombre: "Pedro", promocion_ids: ["P1", "P4"]},        
            {_id: "C4", nombre: "Lucas", promocion_ids: ["P2"]},        
            {_id: "C5", nombre: "María", promocion_ids: ["P3", "P5"]},        
            {_id: "C6", nombre: "José", promocion_ids: ["P4", "P5"]}        
        ];

        await promocionesMM.insertMany(promociones);
        await clientesMM.insertMany(clientes);


//      PARTE 3
//      CONSULTA 1. Compras Online
        const consulta1 = await ventasDestino.find({purchaseMethod:"Online"}).toArray();
        console.log(consulta1);

//      CONSULTA 2. Compra de mayor importe
        const consulta2 = await ventasDestino.aggregate([{$addFields:{importe:{$sum:{
            $map:{
                input:"$items",
                as:"i",
                in:{
                    $multiply:[
                        "$$i.price",
                        "$$i.quantity"
                    ]
                }
            }
        }}}},{$sort:{importe:-1}}, {$limit:1}]).toArray();
        console.log(consulta2);

//      CONSULTA 3. Posteriores al 01/01/2016
        const consulta3 = await ventasDestino.find({saleDate:{$gt:new Date("2016-01-01")}}).toArray();
        console.log(consulta3);
        
//      CONSULTA 4. Cupón utilizado
        const consulta4 = await ventasDestino.find({couponUsed:true}).toArray();
        console.log(consulta4);
        
//      CONSULTA 5. Email y fecha
        const consulta5 = await ventasDestino.find({},{projection:{_id:0,"customer.email":1,saleDate:1}}).toArray();
        console.log(consulta5);

//      CONSULTA 6. Método de compra y cantidad de productos vendidos
        const consulta6 = await ventasDestino.aggregate([{$unwind:"$items"}, {$group:{_id:"$purchaseMethod", cantidadProductos:{$sum:"$items.quantity"}}}]).toArray();
        console.log(consulta6);
        
//      SONSULTA 7. Importe total por sucursal
        const consulta7 = await ventasDestino.aggregate([{$unwind:"$items"}, {$group:{_id:"$storeLocation", importeTotal:{$sum:{$multiply:["$items.price", "$items.quantity"]}}}}]).toArray();
        console.log(consulta7);
        
//      CONSULTA 8. Cantidad de ventas por ciudad
        const consulta8 = await ventasDestino.aggregate([{$group:{_id:"$storeLocation", cantidadVentas:{$sum:1}}}]).toArray();
        console.log(consulta8);

//      CONSULTA 9. Satisfacción >= 4
        const consulta9 = await ventasDestino.find({"customer.satisfaction":{$gte:4}}).toArray();
        console.log(consulta9);

//      CONSULTA 10. London sin cupón
        const consulta10 = await ventasDestino.find({storeLocation:"London", couponUsed:false}).toArray();
        console.log(consulta10);


//      PARTE 4
//      JSON ENVÍOS
        const envio = {venta_id:"ID_VENTA", repartidor:{nombre:"Juan Perez", vehiculo:"Moto"}, fecha_envio:new Date(), entregado:false};
        fs.writeFileSync("envios.json", JSON.stringify(envio, null, 4));





    } catch(error){

    console.error(error);

    } finally {

    await clienteLectura.close();
    await clienteEscritura.close();

    }

}

main();