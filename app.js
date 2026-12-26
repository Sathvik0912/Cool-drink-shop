

const dns = require("dns");

dns.setDefaultResultOrder("ipv4first");

require("dotenv").config();

const http=require("http"); 
const fs=require("fs"); 
const path=require("path");

const crypto = require("crypto");

const IMAGE_DIR = path.join(__dirname, "images");
fs.mkdirSync(IMAGE_DIR, { recursive: true });

const IMAGE_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif"
};

// ===============================
// SUPABASE CONFIGURATION
// ===============================

const SUPABASE_URL=process.env.SUPABASE_URL;
const SUPABASE_KEY=process.env.SUPABASE_KEY;



// ===============================
// SERVER
// ===============================

const PORT=3000;

// ===============================
// SUPABASE SERVER HELPER
// ===============================

async function supabaseRequest(
    endpoint,
    method = "GET",
    body = null,
    prefer = null
) {
    const headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json"
    };

    if (prefer) {
        headers["Prefer"] = prefer;
    }

    const options = {
        method: method,
        headers: headers
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(
        SUPABASE_URL + endpoint,
        options
    );

    const text = await response.text();

    return {
        status: response.status,
        text: text
    };
}


const server=http.createServer(async(req,res)=>{


    // ===============================
// PRODUCT IMAGE UPLOAD API
// ===============================

if (req.url === "/api/product-image" && req.method === "POST") {

    let body = "";
    let bodySize = 0;
    let tooLarge = false;

    req.on("data", chunk => {
        bodySize += chunk.length;

        if (bodySize > 14 * 1024 * 1024) {
            tooLarge = true;
            return;
        }

        if (!tooLarge) {
            body += chunk.toString("utf8");
        }
    });

    req.on("end", () => {

        try {

            if (tooLarge) {
                res.writeHead(413, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    error: "Image upload is too large."
                }));

                return;
            }

            const data = JSON.parse(body || "{}");
            const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/]*={0,2})$/.exec(
    data.imageData || ""
);

            if (!match || !IMAGE_TYPES[match[1]]) {
                res.writeHead(400, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    error: "Unsupported or invalid image."
                }));

                return;
            }

            const mimeType = match[1];
            const extension = IMAGE_TYPES[mimeType];
            const imageBuffer = Buffer.from(match[2], "base64");

            if (
                imageBuffer.length === 0 ||
                imageBuffer.length > 10 * 1024 * 1024
            ) {
                res.writeHead(400, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    error: "Image must be between 1 byte and 10 MB."
                }));

                return;
            }

            // Check the actual file signature, not just the supplied MIME type.
            const signatures = {
                "image/jpeg": buffer =>
                    buffer.length >= 3 &&
                    buffer[0] === 0xFF &&
                    buffer[1] === 0xD8 &&
                    buffer[2] === 0xFF,

                "image/png": buffer =>
                    buffer.length >= 8 &&
                    buffer.subarray(0, 8).equals(
                        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
                    ),

                "image/webp": buffer =>
                    buffer.length >= 12 &&
                    buffer.toString("ascii", 0, 4) === "RIFF" &&
                    buffer.toString("ascii", 8, 12) === "WEBP",

                "image/gif": buffer =>
                    buffer.length >= 6 &&
                    ["GIF87a", "GIF89a"].includes(
                        buffer.toString("ascii", 0, 6)
                    ),

                "image/avif": buffer =>
                    buffer.length >= 12 &&
                    buffer.toString("ascii", 4, 8) === "ftyp" &&
                    ["avif", "avis"].includes(
                        buffer.toString("ascii", 8, 12)
                    )
            };

            if (!signatures[mimeType](imageBuffer)) {
                res.writeHead(400, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    error: "Image content does not match its file type."
                }));

                return;
            }

            
const filename = path.basename(data.filename || "");

if (
    !filename ||
    filename === "." ||
    filename === ".." ||
    path.extname(filename).toLowerCase() !== "." + extension
) {
    res.writeHead(400, {
        "Content-Type": "application/json"
    });
    res.end(JSON.stringify({
        error: "A valid original filename is required."
    }));
    return;
}

const filePath = path.join(IMAGE_DIR, filename);
fs.writeFileSync(filePath, imageBuffer);

            res.writeHead(201, {
                "Content-Type": "application/json"
            });

             res.end(JSON.stringify({
    success: true,
    imageUrl: "/images/" + encodeURIComponent(filename) + "?v=" + Date.now()
}));

        } catch (error) {

            console.error("IMAGE UPLOAD ERROR:", error);

            if (!res.headersSent) {
                res.writeHead(500, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    error: "Could not save product image."
                }));
            }
        }
    });

    return;
}


    // ===============================
// PRODUCTS API
// ===============================

if(req.url==="/api/products" && req.method==="POST"){

    let body="";

    req.on("data",chunk=>{
        body+=chunk;
    });

    req.on("end",async()=>{

        try{

            const data=JSON.parse(body || "{}");
            const action=data.action;

            let endpoint="";
            let method="GET";
            let requestBody=null;

            // GET LEAD UNIT
            // GET LEAD UNIT — NO AUTOMATIC DEFAULT
if(action==="getLeadUnit"){
    res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8"
    });
    res.end(JSON.stringify([]));
    return;
}

            // CHECK DUPLICATE PRODUCT
            else if(action==="checkDuplicate"){

                endpoint=
                    "/rest/v1/products?select=name&name=eq."+
                    encodeURIComponent(data.name);

            }

            // ADD PRODUCT

            // ADD PRODUCT 
            else if(action === "add") {

                const productResult = await supabaseRequest(
                    "/rest/v1/products",
                    "POST",
                    {
                        name: data.name,
                        image_url: data.image_url || null
                    }
                );

                if (
                    productResult.status < 200 ||
                    productResult.status >= 300
                ) {
                    res.writeHead(productResult.status, {
                        "Content-Type": "application/json; charset=utf-8"
                    });

                    res.end(productResult.text);
                    return;
                }

                res.writeHead(201, {
                    "Content-Type": "application/json; charset=utf-8"
                });

                res.end(JSON.stringify({
                    success: true,
                    message: "Product added successfully."
                }));

                return;
            }

            // ADD PRODUCT UNIT
            else if(action==="addProductUnit"){

                endpoint="/rest/v1/product_units";
                method="POST";

                requestBody={
                    product_name:data.product_name,
                    unit:data.unit,
                    cost:data.cost
                };

            }

            // LOAD ALL PRODUCT DATA
            
else if (action === "load") {
    const [
        productsResult,
        buysResult,
        salesResult,
        conversionsResult,
        productUnitsResult
    ] = await Promise.all([
        supabaseRequest(
"/rest/v1/products?select=name,image_url&order=name"
        ),
        supabaseRequest(
            "/rest/v1/buys?select=product_name,unit,quantity"
        ),
        supabaseRequest(
            "/rest/v1/sales?select=item_name,unit,quantity"
        ),
        supabaseRequest(
            "/rest/v1/conversions?select=product_name,from_unit,from_quantity,to_unit,to_quantity"
        ),
        supabaseRequest(
"/rest/v1/product_units?select=id,product_name,unit,cost,mrp,gst_percent,alert&order=product_name,id"    )
    ]);

    const results = [
        productsResult,
        buysResult,
        salesResult,
        conversionsResult,
        productUnitsResult
    ];

    const failedResult = results.find(
        result => result.status < 200 || result.status >= 300
    );

    if (failedResult) {
        console.error(
            "LOAD PRODUCT DATA SUPABASE ERROR:",
            failedResult.status,
            failedResult.text
        );

        res.writeHead(500, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Could not load product data."
        }));

        return;
    }

    const parseArray = (result, name) => {
        const parsed = JSON.parse(result.text);

        if (!Array.isArray(parsed)) {
            console.error(
                "INVALID SUPABASE RESPONSE:",
                name,
                parsed
            );

            throw new Error(
                name + " response is not an array."
            );
        }

        return parsed;
    };

    const products = parseArray(productsResult, "products");
    const buys = parseArray(buysResult, "buys");
    const sales = parseArray(salesResult, "sales");
    const conversions = parseArray(
        conversionsResult,
        "conversions"
    );
    const productUnits = parseArray(
        productUnitsResult,
        "productUnits"
    );

    res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify({
        products,
        buys,
        sales,
        conversions,
        productUnits
    }));

    return;
}

            // LOAD PRODUCT UNIT COST
            
/* LOAD PRODUCT UNIT COST, MRP AND GST */
else if(action==="loadUnitCost"){

    endpoint=
        "/rest/v1/product_units?select=cost,mrp,gst_percent"+
        "&product_name=eq."+
        encodeURIComponent(data.productName)+
        "&unit=eq."+
        encodeURIComponent(data.unit);

}


            // CHECK UNIT
            else if(action==="checkUnit"){

                endpoint=
                    "/rest/v1/product_units?select=id,product_name,unit"+
                    "&unit=eq."+
                    encodeURIComponent(data.unit);

            }

            // LOAD PRODUCT NAMES
            // LOAD PRODUCT NAMES
else if(action==="loadProductNames"){

    endpoint=
        "/rest/v1/products?select=name&order=name";

}

// CREATE GLOBAL UNIT
// CREATE GLOBAL UNIT FOR ALL PRODUCTS

else if (action === "createGlobalUnit") {
    if (!Array.isArray(data.rows) || data.rows.length === 0) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });
        res.end(JSON.stringify({
            error: "No product unit rows were provided."
        }));
        return;
    }

    // Remove duplicate product-unit combinations from the request.
    const uniqueRows = [];
    const seen = new Set();

    for (const row of data.rows) {
        const productName = String(row.product_name || "").trim();
        const unitName = String(row.unit || "").trim();

        if (!productName || !unitName) continue;

        const key = `${productName.toLowerCase()}|${unitName.toLowerCase()}`;

        if (!seen.has(key)) {
            seen.add(key);
            uniqueRows.push({
    product_name: productName,
    unit: unitName,
    cost: null,
    mrp: null,
    gst_percent: null
});
        }
    }

    if (uniqueRows.length === 0) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });
        res.end(JSON.stringify({
            error: "No valid product-unit rows were provided."
        }));
        return;
    }

    // Insert the new unit for existing products.
    endpoint = "/rest/v1/product_units";
    method = "POST";
    requestBody = uniqueRows;
}



// CHECK PRODUCT UNIT
else if(action==="checkProductUnit"){

                endpoint=
                    "/rest/v1/product_units?select=id"+
                    "&product_name=eq."+
                    encodeURIComponent(data.productName)+
                    "&unit=eq."+
                    encodeURIComponent(data.unit);

            }

            // UPDATE PRODUCT
            else if(action==="updateProduct"){

                endpoint=
                    "/rest/v1/products?name=eq."+
                    encodeURIComponent(data.oldName);

                method="PATCH";

                requestBody = {
    name: data.newName
};

if (Object.prototype.hasOwnProperty.call(data, "image_url")) {
    requestBody.image_url = data.image_url || null;
}

            }

            // UPDATE PRODUCT UNITS PRODUCT NAME
            else if(action==="updateProductUnits"){

                endpoint=
                    "/rest/v1/product_units?product_name=eq."+
                    encodeURIComponent(data.oldName);

                method="PATCH";

                requestBody={
                    product_name:data.newName
                };

            }

            // UPDATE BUYS PRODUCT NAME
            else if(action==="updateBuysProduct"){

                endpoint=
                    "/rest/v1/buys?product_name=eq."+
                    encodeURIComponent(data.oldName);

                method="PATCH";

                requestBody={
                    product_name:data.newName
                };

            }

            // UPDATE SALES PRODUCT NAME
            else if(action==="updateSalesProduct"){

                endpoint=
                    "/rest/v1/sales?item_name=eq."+
                    encodeURIComponent(data.oldName);

                method="PATCH";

                requestBody={
                    item_name:data.newName
                };

            }

            // UPDATE CONVERSIONS PRODUCT NAME
            else if(action==="updateConversionsProduct"){

                endpoint=
                    "/rest/v1/conversions?product_name=eq."+
                    encodeURIComponent(data.oldName);

                method="PATCH";

                requestBody={
                    product_name:data.newName
                };

            }

            // DELETE PRODUCT
            
            else if(action==="deleteProduct"){

                const productName =
                    encodeURIComponent(data.name);

                // Delete matching product unit rows first.
                const unitsResult = await supabaseRequest(
                    "/rest/v1/product_units?product_name=eq." +
                    productName,
                    "DELETE"
                );

                if(
                    unitsResult.status < 200 ||
                    unitsResult.status >= 300
                ){
                    res.writeHead(unitsResult.status,{
                        "Content-Type":"application/json; charset=utf-8"
                    });

                    res.end(unitsResult.text);
                    return;
                }

                // Delete the product.
                endpoint =
                    "/rest/v1/products?name=eq." +
                    productName;

                method = "DELETE";
            }

// UPDATE PRODUCT UNIT ALERT THRESHOLD
else if (action === "updateUnitAlert") {

    const id = Number(data.id);
const threshold = Number(data.alert);
    if (
        !Number.isInteger(id) ||
        id <= 0 ||
        !Number.isFinite(threshold) ||
        threshold < 0
    ) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Invalid product unit or alert threshold."
        }));

        return;
    }

    endpoint =
        "/rest/v1/product_units?id=eq." +
        encodeURIComponent(id);

    method = "PATCH";

    requestBody = {
    alert: threshold
};
}

            // UPDATE UNIT COST
            
/* UPDATE UNIT COST, MRP AND GST */
else if(action==="updateUnitCost"){

    endpoint=
        "/rest/v1/product_units?id=eq."+
        encodeURIComponent(data.id);

    method="PATCH";

    requestBody={
        cost:data.cost,
        mrp:data.mrp,
        gst_percent:data.gst_percent
    };

}


            // INSERT UNIT COST
            
/* INSERT UNIT COST, MRP AND GST */
else if(action==="insertUnitCost"){

    endpoint="/rest/v1/product_units";

    method="POST";

    requestBody={
        product_name:data.productName,
        unit:data.unit,
        cost:data.cost,
        mrp:data.mrp,
        gst_percent:data.gst_percent
    };

}


            // UPDATE LEAD PRODUCT COST
            else if(action==="updateLeadProductCost"){

                endpoint=
                    "/rest/v1/products?name=eq."+
                    encodeURIComponent(data.productName);

                method="PATCH";

                requestBody={
                    cost:data.cost
                };

            }

            
           // LOAD UNITS
           else if(action==="loadUnits"){

               endpoint=
                   "/rest/v1/product_units?select=unit&order=id";

           }

           // LOAD SAVED GLOBAL UNIT FROM SUPABASE
           else if(action==="loadGlobalUnit"){

               endpoint=
                   "/rest/v1/app_settings"+
                   "?select=setting_value"+
                   "&setting_key=eq.global_unit"+
                   "&limit=1";

               method="GET";

           }

           // SAVE GLOBAL UNIT TO SUPABASE
          
// SAVE GLOBAL UNIT TO SUPABASE
else if (action === "saveGlobalUnit") {

    const selectedUnit = String(data.setting_value || "").trim();

    if (!selectedUnit) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Please select a global unit."
        }));

        return;
    }

    // Check whether the global-unit setting already exists.
    const checkResult = await supabaseRequest(
        "/rest/v1/app_settings" +
        "?select=setting_key" +
        "&setting_key=eq.global_unit" +
        "&limit=1",
        "GET"
    );

    if (
        checkResult.status < 200 ||
        checkResult.status >= 300
    ) {
        console.error(
            "CHECK GLOBAL UNIT ERROR:",
            checkResult.status,
            checkResult.text
        );

        res.writeHead(500, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Could not check the global-unit setting in Supabase."
        }));

        return;
    }

    let existingRows;

    try {
        existingRows = JSON.parse(checkResult.text || "[]");
    } catch (error) {
        throw new Error("Invalid response while checking global-unit setting.");
    }

    if (!Array.isArray(existingRows)) {
        throw new Error("Unexpected response while checking global-unit setting.");
    }

    const settingExists = existingRows.length > 0;

    // Update the existing row or insert it if it is missing.
    const saveResult = await supabaseRequest(
        settingExists
            ? "/rest/v1/app_settings?setting_key=eq.global_unit"
            : "/rest/v1/app_settings",
        settingExists ? "PATCH" : "POST",
        {
            setting_key: "global_unit",
            setting_value: selectedUnit,
            updated_at: new Date().toISOString()
        }
    );

    if (
        saveResult.status < 200 ||
        saveResult.status >= 300
    ) {
        console.error(
            "SAVE GLOBAL UNIT ERROR:",
            saveResult.status,
            saveResult.text
        );

        res.writeHead(500, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Supabase could not save the global unit.",
            details: saveResult.text
        }));

        return;
    }

    // Verify that the selected value was actually stored.
    const verifyResult = await supabaseRequest(
        "/rest/v1/app_settings" +
        "?select=setting_value" +
        "&setting_key=eq.global_unit" +
        "&limit=1",
        "GET"
    );

    if (
        verifyResult.status < 200 ||
        verifyResult.status >= 300
    ) {
        console.error(
            "VERIFY GLOBAL UNIT ERROR:",
            verifyResult.status,
            verifyResult.text
        );

        res.writeHead(500, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "The save was attempted, but verification failed."
        }));

        return;
    }

    const savedRows = JSON.parse(verifyResult.text || "[]");

    if (
        !Array.isArray(savedRows) ||
        savedRows.length === 0 ||
        String(savedRows[0].setting_value || "").trim() !== selectedUnit
    ) {
        console.error(
            "GLOBAL UNIT VERIFICATION FAILED:",
            verifyResult.text
        );

        res.writeHead(500, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "The selected global unit was not confirmed in Supabase."
        }));

        return;
    }

    res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify({
        success: true,
        setting_value: savedRows[0].setting_value,
        message: "Global unit saved successfully."
    }));

    return;
}



            // DELETE UNIT
            else if(action==="deleteUnit"){

                endpoint=
                    "/rest/v1/product_units?unit=eq."+
                    encodeURIComponent(data.unit);

                method="DELETE";

            }

            // UPDATE UNIT
            else if(action==="updateUnit"){

                endpoint=
                    "/rest/v1/product_units?unit=eq."+
                    encodeURIComponent(data.oldUnit);

                method="PATCH";

                requestBody={
                    unit:data.newUnit
                };

            }

            // UPDATE PRODUCTS UNIT
            else if(action==="updateProductsUnit"){

                endpoint=
                    "/rest/v1/products?unit=eq."+
                    encodeURIComponent(data.oldUnit);

                method="PATCH";

                requestBody={
                    unit:data.newUnit
                };

            }

            // UPDATE BUYS UNIT
            else if(action==="updateBuysUnit"){

                endpoint=
                    "/rest/v1/buys?unit=eq."+
                    encodeURIComponent(data.oldUnit);

                method="PATCH";

                requestBody={
                    unit:data.newUnit
                };

            }

            // UPDATE SALES UNIT
            else if(action==="updateSalesUnit"){

                endpoint=
                    "/rest/v1/sales?unit=eq."+
                    encodeURIComponent(data.oldUnit);

                method="PATCH";

                requestBody={
                    unit:data.newUnit
                };

            }

            // UPDATE CONVERSIONS FROM UNIT
            else if(action==="updateConversionsFromUnit"){

                endpoint=
                    "/rest/v1/conversions?from_unit=eq."+
                    encodeURIComponent(data.oldUnit);

                method="PATCH";

                requestBody={
                    from_unit:data.newUnit
                };

            }

            // UPDATE CONVERSIONS TO UNIT
            else if(action==="updateConversionsToUnit"){

                endpoint=
                    "/rest/v1/conversions?to_unit=eq."+
                    encodeURIComponent(data.oldUnit);

                method="PATCH";

                requestBody={
                    to_unit:data.newUnit
                };

            }
// ===============================
// ADD CONVERSION
// ===============================

else if(action==="addConversion"){

    endpoint="/rest/v1/conversions";

    method="POST";

    requestBody={
        conversion_no:data.conversion_no,
        product_name:data.product_name,
        from_unit:data.from_unit,
        from_quantity:data.from_quantity,
        to_unit:data.to_unit,
        to_quantity:data.to_quantity,
        conversion_rate:data.conversion_rate,
        conversion_date:data.conversion_date
    };

}

// ===============================
// UPDATE CONVERSION
// ===============================

else if(action==="updateConversion"){

    endpoint=
        "/rest/v1/conversions?conversion_no=eq."+
        encodeURIComponent(data.conversion_no);

    method="PATCH";

    requestBody={
        product_name:data.product_name,
        from_unit:data.from_unit,
        from_quantity:data.from_quantity,
        to_unit:data.to_unit,
        to_quantity:data.to_quantity,
        conversion_rate:data.conversion_rate,
        conversion_date:data.conversion_date
    };

}

// ===============================
// LOAD CONVERSIONS
// ===============================

else if(action==="loadConversions"){

    endpoint=
        "/rest/v1/conversions"+
        "?select=*"+
        "&order=conversion_no.asc";

    method="GET";

}

// ===============================
// DELETE CONVERSION
// ===============================

else if(action==="deleteConversion"){

    endpoint=
        "/rest/v1/conversions?conversion_no=eq."+
        encodeURIComponent(data.conversion_no);

    method="DELETE";

}
            else{

                res.writeHead(400,{
                    "Content-Type":"application/json; charset=utf-8"
                });

                res.end(JSON.stringify({
                    error:"Unknown products action"
                }));

                return;
            }

            
const result = await supabaseRequest(
    endpoint,
    method,
    requestBody
);


res.writeHead(result.status, {
    "Content-Type": "application/json; charset=utf-8"
});

res.end(result.text);

                } catch (error) {
            console.error("PRODUCTS API ERROR:", error);

            res.writeHead(500, {
                "Content-Type": "application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                error: error.message || "Products API error"
            }));
        }

    });

    return;
}



// ===============================
// BUYS API
// ===============================

if(req.url==="/api/buys" && req.method==="POST"){

    let body="";

    req.on("data",chunk=>{
        body+=chunk;
    });

    req.on("end",async()=>{

        try{

            const data=JSON.parse(body || "{}");
            const action=data.action;

            let endpoint="";
            let method="GET";
            let requestBody=null;

            // ===============================
            // ADD BUY
            // ===============================

            if(action==="add"){

                endpoint="/rest/v1/buys";

                method="POST";

                requestBody={
                    product_name:data.product_name,
                    unit:data.unit,
                    quantity:data.quantity,
                    total_cost:data.total_cost,
                    buy_date:data.buy_date
                };

            }

            // ===============================
            // LOAD ALL BUYS
            // ===============================

            else if (action === "load") 
                { endpoint = "/rest/v1/buys" + 
                    "?select=buy_no,product_name,unit,quantity,total_cost,buy_date" + 
                    "&order=buy_no.desc"; 
                    method = "GET"; 
                }

            
// CREATE GLOBAL UNIT FOR ALL PRODUCTS

else if (action === "createGlobalUnit") {
    if (!Array.isArray(data.rows) || data.rows.length === 0) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });
        res.end(JSON.stringify({
            error: "No product unit rows were provided."
        }));
        return;
    }

    // Remove duplicate product-unit combinations from the request.
    const uniqueRows = [];
    const seen = new Set();

    for (const row of data.rows) {
        const productName = String(row.product_name || "").trim();
        const unitName = String(row.unit || "").trim();

        if (!productName || !unitName) continue;

        const key = `${productName.toLowerCase()}|${unitName.toLowerCase()}`;

        if (!seen.has(key)) {
            seen.add(key);
            uniqueRows.push({
    product_name: productName,
    unit: unitName,
    cost: null,
    mrp: null,
    gst_percent: null
});
        }
    }

    if (uniqueRows.length === 0) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });
        res.end(JSON.stringify({
            error: "No valid product-unit rows were provided."
        }));
        return;
    }

    // Insert the new unit for existing products.
    endpoint = "/rest/v1/product_units";
    method = "POST";
    requestBody = uniqueRows;
}



            // ===============================
            // LOAD OLD BUY
            // ===============================

            else if(action==="getBuy"){

                endpoint=
                    "/rest/v1/buys" +
        "?select=buy_no,product_name,unit,quantity,total_cost" +
        "&buy_no=eq." +
                    encodeURIComponent(data.buy_no);

                method="GET";

            }

            // ===============================
            // LOAD BUYS FOR STOCK CHECK
            // ===============================

            else if(action==="getAllBuyStock"){

                endpoint=
                    "/rest/v1/buys"+
        "?select=buy_no,product_name,unit,quantity";

                method="GET";

            }

            // ===============================
            // LOAD SALES FOR STOCK CHECK
            // ===============================

            else if(action==="getAllSalesStock"){

                endpoint=
                    "/rest/v1/sales"+
                    "?select=item_name,unit,quantity";

                method="GET";

            }

            // ===============================
            // UPDATE BUY
            // ===============================

            else if(action==="update"){

                endpoint=
                    "/rest/v1/buys"+
                    "?buy_no=eq."+
                    encodeURIComponent(data.buy_no);

                method="PATCH";

                requestBody={
                    product_name:data.product_name,
                    unit:data.unit,
                    quantity:data.quantity,
                    total_cost:data.total_cost,
                    buy_date:data.buy_date
                };

            }

            // ===============================
            // DELETE BUY
            // ===============================

            else if(action==="delete"){

                endpoint=
                    "/rest/v1/buys"+
                    "?buy_no=eq."+
                    encodeURIComponent(data.buy_no);

                method="DELETE";

            }

            


            // ===============================
            // UNKNOWN ACTION
            // ===============================

            else{

                res.writeHead(400,{
                    "Content-Type":
                    "application/json; charset=utf-8"
                });

                res.end(JSON.stringify({
                    error:"Unknown buys action"
                }));

                return;

            }


            const result=
                await supabaseRequest(
                    endpoint,
                    method,
                    requestBody
                );


            res.writeHead(
                result.status,
                {
                    "Content-Type":
                    "application/json; charset=utf-8"
                }
            );

            res.end(
                result.text
            );


        }catch(error){

            console.error(
                "BUYS API ERROR:",
                error
            );

            res.writeHead(500,{
                "Content-Type":
                "application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                error:"Buys API error"
            }));

        }

    });

    return;
}

// ===============================
// SALES API
// ===============================

if(req.url==="/api/sales" && req.method==="POST"){

    let body="";

    req.on("data",chunk=>{
        body+=chunk;
    });

    req.on("end",async()=>{

        try{

            const data=JSON.parse(body || "{}");
            const action=data.action;

            let endpoint="";
            let method="GET";
            let requestBody=null;
            let prefer = null;

            // ===============================
            // LOAD SALE PRODUCTS
            // ===============================

            if(action==="loadProducts"){

                endpoint=
                    "/rest/v1/products"+
                    "?select=name"+
                    "&order=name";

                method="GET";

            }

            // ===============================
            // GET PRODUCT UNIT COST
            // ===============================

            // ===============================
// GET PRODUCT UNIT INVOICE DETAILS
// MRP, CS RATE, GST%
// ===============================

else if (action === "getUnitInvoiceDetails") {

    const productName = String(
        data.product_name || ""
    ).trim();

    const unit = String(
        data.unit || ""
    ).trim();

    if (!productName || !unit) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Product name and unit are required."
        }));

        return;
    }

    endpoint =
        "/rest/v1/product_units" +
        "?select=product_name,unit,mrp,cost,gst_percent" +
        "&product_name=eq." +
        encodeURIComponent(productName) +
        "&unit=eq." +
        encodeURIComponent(unit);

    method = "GET";
}

// ===============================
// GET PRODUCT UNIT COST
// ===============================

else if(action==="getUnitCost"){

    endpoint=
        "/rest/v1/product_units"+
        "?select=cost"+
        "&product_name=eq."+
        encodeURIComponent(data.product_name)+
        "&unit=eq."+
        encodeURIComponent(data.unit);

    method="GET";

}

            // ===============================
// GET PRODUCT UNIT GST
// ===============================

else if (action === "getUnitGST") {

    endpoint =
        "/rest/v1/product_units" +
        "?select=gst_percent" +
        "&product_name=eq." +
        encodeURIComponent(data.product_name) +
        "&unit=eq." +
        encodeURIComponent(data.unit);

    method = "GET";
}

            // ===============================
            // LOAD GLOBAL UNITS
            // ===============================

            else if(action==="loadUnits"){

                endpoint=
                    "/rest/v1/product_units"+
                    "?select=unit"+
                    "&order=id";

                method="GET";

            }

            // ===============================
            // CHECK PRODUCT
            // ===============================

            else if(action==="checkProduct"){

                endpoint=
                    "/rest/v1/products"+
                    "?select=name"+
                    "&name=eq."+
                    encodeURIComponent(data.product_name);

                method="GET";

            }

            // ===============================
            // LOAD BUY STOCK
            // ===============================

            else if(action==="loadBuyStock"){

                endpoint=
                    "/rest/v1/buys"+
                    "?select=quantity"+
                    "&product_name=eq."+
                    encodeURIComponent(data.product_name)+
                    "&unit=eq."+
                    encodeURIComponent(data.unit);

                method="GET";

            }

            // ===============================
            // LOAD EXISTING SALES
            // ===============================

            else if(action==="loadProductSales"){

                endpoint=
                    "/rest/v1/sales"+
                    "?select=quantity"+
                    "&item_name=eq."+
                    encodeURIComponent(data.product_name)+
                    "&unit=eq."+
                    encodeURIComponent(data.unit);

                method="GET";

            }

            // ===============================
            // LOAD CONVERSIONS
            // ===============================

            else if(action==="loadConversions"){
    endpoint="/rest/v1/conversions?select=product_name,from_unit,from_quantity,to_unit,to_quantity&product_name=eq."+encodeURIComponent(data.product_name);
    method="GET";
}

            // ===============================
            // ADD SALE
            // ===============================

            else if(action==="add"){

                endpoint="/rest/v1/sales";

                method="POST";

                requestBody={
                    item_name:data.item_name,
                    unit:data.unit,
                    quantity:data.quantity,
                    cost:data.cost,
                    sold_to:data.sold_to,
                    sold_date:data.sold_date,
                    sold_time: data.sold_time,
                    

                };

            }

            // ===============================
            // LOAD SALES
            // ===============================

            else if(action==="load"){

                endpoint=
                    "/rest/v1/sales"+
"?select=sale_no,item_name,unit,quantity,cost,sold_to,sold_date,sold_time"+
                    "&order=sale_no.desc";

                method="GET";

            }

            // ===============================
            // GET CURRENT SALE
            // ===============================

            else if(action==="getSale"){

    endpoint=
        "/rest/v1/sales"+
        "?select=sale_no,item_name,unit,quantity,cost,sold_to,sold_date"+
        "&sale_no=eq."+
        encodeURIComponent(data.sale_no);

    method="GET";

}

            // ===============================
            // LOAD ALL BUYS FOR STOCK
            // ===============================

            else if(action==="loadAllBuys"){

                endpoint=
                    "/rest/v1/buys"+
                    "?select=product_name,unit,quantity";

                method="GET";

            }

            // ===============================
            // LOAD ALL SALES FOR STOCK
            // ===============================

            else if(action==="loadAllSales"){

                endpoint=
                    "/rest/v1/sales"+
                    "?select=sale_no,item_name,unit,quantity";

                method="GET";

            }

            // ===============================
            // UPDATE SALE
            // ===============================

            else if(action==="update"){

                endpoint=
                    "/rest/v1/sales"+
                    "?sale_no=eq."+
                    encodeURIComponent(data.sale_no);

                method="PATCH";

                requestBody={
                    item_name:data.item_name,
                    unit:data.unit,
                    quantity:data.quantity,
                    cost:data.cost,
                    sold_to:data.sold_to,
                    sold_date:data.sold_date,
                };

            }

            // ===============================
            // DELETE SALE
            // ===============================

            else if(action==="delete"){

                endpoint=
                    "/rest/v1/sales"+
                    "?sale_no=eq."+
                    encodeURIComponent(data.sale_no);

                method="DELETE";

            }
            

/* =========================
   CUSTOMER CARTS: LOAD PEOPLE
========================= */
else if (action === "loadCustomerCarts") {
    endpoint =
        "/rest/v1/customer_carts" +
        "?select=phone,person_name,address,gstin,created_at" +
        "&order=created_at.desc";

    method = "GET";
}



/* =========================
   CUSTOMER CARTS: CREATE PERSON
========================= */
else if (action === "createCustomerCart") {
    const personName = String(data.person_name || "").trim();
    const phoneNumber = String(
        data.phone_number || data.phone || ""
    ).trim();
    const address = String(data.address || "").trim();
    const gstin = String(data.gstin || "").trim();

    if (!personName || !phoneNumber || !address) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Customer name, phone number, and address are required."
        }));

        return;
    }

    endpoint = "/rest/v1/customer_carts";
    method = "POST";

    requestBody = {
        person_name: personName,
        phone: phoneNumber,
        address: address,
        gstin: gstin || null
    };
}




/* =========================
   CUSTOMER CARTS: UPDATE PERSON
   PHONE NUMBER IS THE CUSTOMER KEY
========================= */
else if (action === "renameCustomerCart") {
    const oldPhoneNumber = String(
        data.old_phone_number || data.phone_number || data.phone || ""
    ).trim();

    const personName = String(data.person_name || "").trim();
    const newPhoneNumber = String(
        data.new_phone_number || data.phone_number || data.phone || ""
    ).trim();
    const address = String(data.address || "").trim();
    const gstin = String(data.gstin || "").trim();

    if (
        !oldPhoneNumber ||
        !newPhoneNumber ||
        !personName ||
        !address
    ) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Valid customer details are required."
        }));

        return;
    }

    // If the phone number changes, update the customer's cart
    // references first so the cart remains associated with them.
    if (oldPhoneNumber !== newPhoneNumber) {
        const cartUpdate = await supabaseRequest(
            "/rest/v1/cart?phone_number=eq." +
                encodeURIComponent(oldPhoneNumber),
            "PATCH",
            {
                phone_number: newPhoneNumber
            }
        );

        if (cartUpdate.status < 200 || cartUpdate.status >= 300) {
            res.writeHead(cartUpdate.status, {
                "Content-Type": "application/json; charset=utf-8"
            });

            res.end(cartUpdate.text);
            return;
        }
    }

    endpoint =
        "/rest/v1/customer_carts?phone=eq." +
        encodeURIComponent(oldPhoneNumber);

    method = "PATCH";

    requestBody = {
        phone: newPhoneNumber,
        person_name: personName,
        address: address,
        gstin: gstin || null
    };
}


/* =========================
   CUSTOMER CARTS: DELETE PERSON
   ONLY WHEN THE CART IS EMPTY
========================= */
else if (action === "deleteCustomerCart") {
    const phoneNumber = String(
        data.phone_number || data.old_phone_number || ""
    ).trim();

    if (!phoneNumber) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "A valid customer phone number is required."
        }));

        return;
    }

    const itemsResult = await supabaseRequest(
        "/rest/v1/cart" +
            "?select=cart_id" +
            "&phone_number=eq." +
            encodeURIComponent(phoneNumber) +
            "&limit=1",
        "GET"
    );

    if (
        itemsResult.status < 200 ||
        itemsResult.status >= 300
    ) {
        res.writeHead(itemsResult.status, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(itemsResult.text);
        return;
    }

    const existingItems = JSON.parse(itemsResult.text || "[]");

    if (Array.isArray(existingItems) && existingItems.length > 0) {
        res.writeHead(409, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "This customer's cart is not empty. Remove its items before deleting the customer."
        }));

        return;
    }

    endpoint =
    "/rest/v1/customer_carts?phone=eq." +
    encodeURIComponent(phoneNumber);

method = "DELETE";
}



/* =========================
   CART: RENAME UNIT
   GLOBAL UNIT RENAME
========================= */
else if (action === "renameCartUnit") {
    endpoint =
        "/rest/v1/cart?unit=eq." +
        encodeURIComponent(data.oldUnit);

    method = "PATCH";

    requestBody = {
        unit: data.newUnit
    };
}


/* =========================
   CART: LOAD ITEMS FOR ONE CUSTOMER
========================= */


else if (action === "loadCart") {
    const phoneNumber = String(data.phone_number || "").trim();

    if (!phoneNumber) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Please select a customer before loading cart items."
        }));

        return;
    }

    endpoint =
    "/rest/v1/cart" +
    "?select=cart_id,phone_number,product_name,unit,quantity,cost,manual_cost,gst_percent,manual_gst" +
    "&phone_number=eq." +
    encodeURIComponent(phoneNumber) +
    "&order=cart_id.asc";

    method = "GET";
}




/* =========================
   CART: ADD ITEM
========================= */

else if (action === "addCartItem") {
    const phoneNumber = String(data.phone_number || "").trim();

    if (!phoneNumber) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Please select a customer before adding items."
        }));

        return;
    }

    endpoint = "/rest/v1/cart";
    method = "POST";

    requestBody = {
        phone_number: phoneNumber,
        product_name: data.product_name,
        unit: data.unit,
        quantity: data.quantity,
        cost: data.cost,
        manual_cost: data.manual_cost,
        gst_percent: data.gst_percent,
        manual_gst: data.manual_gst
    };
}



/* =========================
   CART: UPDATE ITEM
   MATCH ITEM AND CUSTOMER
========================= */

else if (action === "updateCartItem") {
    const cartId = Number(data.cart_id);
    const phoneNumber = String(data.phone_number || "").trim();

    if (
        !Number.isSafeInteger(cartId) ||
        cartId <= 0 ||
        !phoneNumber
    ) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "A valid cart item and customer are required."
        }));

        return;
    }

    endpoint =
        "/rest/v1/cart" +
        "?cart_id=eq." +
        encodeURIComponent(cartId) +
        "&phone_number=eq." +
        encodeURIComponent(phoneNumber);

    method = "PATCH";

    requestBody = {
        product_name: data.product_name,
        unit: data.unit,
        quantity: data.quantity,
        cost: data.cost,
        manual_cost: data.manual_cost,
        gst_percent: data.gst_percent,
        manual_gst: data.manual_gst
    };
}



/* =========================
   CART: DELETE ITEM
   MATCH ITEM AND CUSTOMER
========================= */
else if (action === "deleteCartItem") {
    const cartId = Number(data.cart_id);
    const phoneNumber = String(data.phone_number || "").trim();

    if (
        !Number.isSafeInteger(cartId) ||
        cartId <= 0 ||
        !phoneNumber
    ) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "A valid cart item and customer are required."
        }));

        return;
    }

    endpoint =
        "/rest/v1/cart" +
        "?cart_id=eq." +
        encodeURIComponent(cartId) +
        "&phone_number=eq." +
        encodeURIComponent(phoneNumber);

    method = "DELETE";
}


/* =========================
   CART: CLEAR ONE CUSTOMER'S ITEMS
========================= */
else if (action === "clearCart") {
    const phoneNumber = String(data.phone_number || "").trim();

    if (!phoneNumber) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Please select a customer before clearing the cart."
        }));

        return;
    }

    endpoint =
        "/rest/v1/cart" +
        "?phone_number=eq." +
        encodeURIComponent(phoneNumber);

    method = "DELETE";
}


            
            
            
            // ===============================
            // ESTIMATED BILLS: LOAD SAVED BILLS
            // ===============================
            else if (action === "loadEstimatedBills") {
                endpoint =
                    "/rest/v1/estimated_bills" +
                    "?select=bill_no:bill_number,bill_date,customer_phone,customer_name,total_amount,created_at" +
                    "&order=bill_number.desc";

                method = "GET";
            }

            // ===============================
            // ESTIMATED BILLS: LOAD ONE SAVED BILL
            // ===============================
            else if (action === "getEstimatedBill") {
                const billNo = Number(data.bill_no);

                if (!Number.isSafeInteger(billNo) || billNo <= 0) {
                    res.writeHead(400, {
                        "Content-Type": "application/json; charset=utf-8"
                    });
                    res.end(JSON.stringify({
                        error: "A valid bill number is required."
                    }));
                    return;
                }

                endpoint =
                    "/rest/v1/estimated_bills" +
                    "?select=bill_no:bill_number,id,customer_phone,customer_name,customer_address,customer_gstin,bill_date,items,total_quantity,total_amount,created_at" +
                    "&bill_number=eq." +
                    encodeURIComponent(billNo) +
                    "&limit=1";

                method = "GET";
            }

            // ===============================
            // ESTIMATED BILLS: SAVE BILL SNAPSHOT
            // ===============================
            else if (action === "saveEstimatedBill") {
                const phoneNumber = String(
                    data.phone_number || ""
                ).trim();

                if (!phoneNumber) {
                    res.writeHead(400, {
                        "Content-Type": "application/json; charset=utf-8"
                    });
                    res.end(JSON.stringify({
                        error: "Please select a customer."
                    }));
                    return;
                }

                // Load the customer details.
                const customerResult = await supabaseRequest(
                    "/rest/v1/customer_carts" +
                    "?select=phone,person_name,address,gstin" +
                    "&phone=eq." +
                    encodeURIComponent(phoneNumber) +
                    "&limit=1",
                    "GET"
                );

                if (
                    customerResult.status < 200 ||
                    customerResult.status >= 300
                ) {
                    res.writeHead(customerResult.status, {
                        "Content-Type": "application/json; charset=utf-8"
                    });
                    res.end(customerResult.text);
                    return;
                }

                const customers = JSON.parse(
                    customerResult.text || "[]"
                );

                if (!Array.isArray(customers) || customers.length === 0) {
                    res.writeHead(404, {
                        "Content-Type": "application/json; charset=utf-8"
                    });
                    res.end(JSON.stringify({
                        error: "Customer not found. Refresh the customer list and try again."
                    }));
                    return;
                }

                const customer = customers[0];

                // Load this customer's cart items.
                const cartResult = await supabaseRequest(
                    "/rest/v1/cart" +
                    "?select=product_name,unit,quantity,cost" +
                    "&phone_number=eq." +
                    encodeURIComponent(phoneNumber) +
                    "&order=cart_id.asc",
                    "GET"
                );

                if (
                    cartResult.status < 200 ||
                    cartResult.status >= 300
                ) {
                    res.writeHead(cartResult.status, {
                        "Content-Type": "application/json; charset=utf-8"
                    });
                    res.end(cartResult.text);
                    return;
                }

                const cartRows = JSON.parse(
                    cartResult.text || "[]"
                );

                if (!Array.isArray(cartRows) || cartRows.length === 0) {
                    res.writeHead(409, {
                        "Content-Type": "application/json; charset=utf-8"
                    });
                    res.end(JSON.stringify({
                        error: "This customer's cart is empty. Add items before saving an estimated bill."
                    }));
                    return;
                }

                const items = [];
                const totalQuantity = {};
                let totalAmount = 0;

                for (const row of cartRows) {
                    const productName = String(
                        row.product_name || ""
                    ).trim();

                    const unit = String(
                        row.unit || ""
                    ).trim();

                    const quantity = Number(row.quantity);
                    const price = Number(row.cost);

                    if (
                        !productName ||
                        !unit ||
                        !Number.isFinite(quantity) ||
                        quantity <= 0 ||
                        !Number.isFinite(price) ||
                        price < 0
                    ) {
                        res.writeHead(400, {
                            "Content-Type": "application/json; charset=utf-8"
                        });
                        res.end(JSON.stringify({
                            error: "A cart item has invalid product, unit, quantity, or price information."
                        }));
                        return;
                    }

                    const amount = Math.round(
                        price * quantity * 100
                    ) / 100;

                    items.push({
                        product_name: productName,
                        unit: unit,
                        quantity: quantity,
                        price: price,
                        amount: amount
                    });

                    totalQuantity[unit] =
                        (totalQuantity[unit] || 0) + quantity;

                    totalAmount += amount;
                }

                totalAmount = Math.round(totalAmount * 100) / 100;

                const billDate = new Intl.DateTimeFormat(
                    "en-CA",
                    {
                        timeZone: "Asia/Kolkata",
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit"
                    }
                ).format(new Date());

                // Supabase generates bill_number automatically.
                endpoint =
                    "/rest/v1/estimated_bills" +
                    "?select=bill_no:bill_number,id,customer_phone,customer_name,customer_address,customer_gstin,bill_date,items,total_quantity,total_amount,created_at";

                method = "POST";

                requestBody = {
                    customer_phone: String(
                        customer.phone || phoneNumber
                    ),
                    customer_name: String(
                        customer.person_name || ""
                    ),
                    customer_address: String(
                        customer.address || ""
                    ),
                    customer_gstin: customer.gstin || null,
                    bill_date: billDate,
                    items: items,
                    total_quantity: totalQuantity,
                    total_amount: totalAmount
                };

                // Return the saved row, including its generated bill number.
                prefer = "return=representation";
            }

            // ===============================
// ESTIMATED BILL: FIND ITS SAVED INVOICE
// ===============================
else if (action === "getSavedInvoiceForBill") {
    const billNo = Number(data.bill_no);

    if (!Number.isSafeInteger(billNo) || billNo <= 0) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "A valid estimated bill number is required."
        }));

        return;
    }

    // Load the saved estimated bill.
    const billResult = await supabaseRequest(
        "/rest/v1/estimated_bills" +
        "?select=bill_number,customer_phone,bill_date,items" +
        "&bill_number=eq." +
        encodeURIComponent(billNo) +
        "&limit=1",
        "GET"
    );

    if (
        billResult.status < 200 ||
        billResult.status >= 300
    ) {
        res.writeHead(billResult.status, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(billResult.text);
        return;
    }

    const bills = JSON.parse(billResult.text || "[]");

    if (!Array.isArray(bills) || bills.length === 0) {
        res.writeHead(404, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "The saved estimated bill was not found."
        }));

        return;
    }

    const bill = bills[0];
    const billPhone = String(bill.customer_phone || "").trim();
    const billDate = String(bill.bill_date || "").slice(0, 10);

    if (!billPhone || !Array.isArray(bill.items) || bill.items.length === 0) {
        res.writeHead(404, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "This estimated bill does not contain enough information to identify its invoice."
        }));

        return;
    }

    // Load saved invoices belonging to this customer.
    const invoiceResult = await supabaseRequest(
        "/rest/v1/invoices" +
        "?select=invoice_number,invoice_date,customer_name,customer_phone," +
        "customer_address,customer_gstin,seller_name,seller_address," +
        "seller_phone,seller_gstin,items,total_cgst,total_sgst,total_gst," +
        "total_amount,created_at" +
        "&customer_phone=eq." +
        encodeURIComponent(billPhone) +
        "&order=created_at.desc" +
        "&limit=200",
        "GET"
    );

    if (
        invoiceResult.status < 200 ||
        invoiceResult.status >= 300
    ) {
        res.writeHead(invoiceResult.status, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(invoiceResult.text);
        return;
    }

    const invoices = JSON.parse(invoiceResult.text || "[]");

    // Normalize items so their order does not affect matching.
    function getItemKeys(items, isInvoice) {
        if (!Array.isArray(items) || items.length === 0) {
            return null;
        }

        const keys = [];

        for (const item of items) {
            const name = String(
                isInvoice
                    ? (item.name || item.product_name || "")
                    : (item.product_name || item.name || "")
            ).trim().toLowerCase();

            const unit = String(item.unit || "")
                .trim()
                .toLowerCase();

            const quantity = Number(item.quantity);

            if (
                !name ||
                !unit ||
                !Number.isFinite(quantity)
            ) {
                return null;
            }

            keys.push(JSON.stringify([
                name,
                unit,
                Math.round(quantity * 1000000) / 1000000
            ]));
        }

        return keys.sort();
    }

    const billKeys = getItemKeys(bill.items, false);

    if (!billKeys) {
        res.writeHead(404, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "The estimated bill's items could not be matched safely."
        }));

        return;
    }

    // Match customer, bill date, and all product/unit/quantity details.
    const matches = invoices.filter(function (invoice) {
        const invoiceDate = String(
            invoice.invoice_date || ""
        ).slice(0, 10);

        if (invoiceDate !== billDate) {
            return false;
        }

        const invoiceKeys = getItemKeys(invoice.items, true);

        if (!invoiceKeys || invoiceKeys.length !== billKeys.length) {
            return false;
        }

        return invoiceKeys.every(function (key, index) {
            return key === billKeys[index];
        });
    });

    if (matches.length === 0) {
        res.writeHead(404, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "No saved invoice matching this customer, date, and bill items was found."
        }));

        return;
    }

    if (matches.length > 1) {
        res.writeHead(409, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "More than one saved invoice matches this estimated bill. No invoice was opened because the correct one cannot be identified safely."
        }));

        return;
    }

    // Return the existing saved invoice. Do not create or modify anything.
    res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(matches[0]));
    return;
}

            // ===============================
// INVOICES: SAVE INVOICE SNAPSHOT
// ===============================
else if (action === "saveInvoice") {
    const invoice = data.invoice || {};

    const invoiceNumber = String(invoice.invoice_no || "").trim();
    const customerName = String(invoice.customer_name || "").trim();
    const customerPhone = String(invoice.customer_phone || "").trim();
const invoiceDate = new Date().toISOString(); 
 const items = invoice.items;

    const totalAmount = Number(invoice.grand_total);
    const totalCGST = Number(invoice.total_cgst);
    const totalSGST = Number(invoice.total_sgst);
    const totalGST = Number(invoice.total_gst);

    if (
        !invoiceNumber ||
        !customerName ||
        !customerPhone ||
        !invoiceDate ||
        !Array.isArray(items) ||
        items.length === 0 ||
        !Number.isFinite(totalAmount) ||
        totalAmount < 0 ||
        !Number.isFinite(totalCGST) ||
        totalCGST < 0 ||
        !Number.isFinite(totalSGST) ||
        totalSGST < 0 ||
        !Number.isFinite(totalGST) ||
        totalGST < 0
    ) {
        res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error: "Invoice details are incomplete or invalid."
        }));

        return;
    }

    endpoint =
        "/rest/v1/invoices" +
        "?select=invoice_number,invoice_date,customer_name,total_amount,created_at";

    method = "POST";

    requestBody = {
        invoice_number: invoiceNumber,
        invoice_date: invoiceDate,

        customer_name: customerName,
        customer_phone: customerPhone,
        customer_address: String(invoice.customer_address || ""),
        customer_gstin: String(invoice.customer_gstin || "") || null,

        seller_name: String(invoice.seller_name || ""),
        seller_address: String(invoice.seller_address || ""),
        seller_phone: String(invoice.seller_phone || ""),
        seller_gstin: String(invoice.seller_gstin || "") || null,

        items: items,
        total_cgst: totalCGST,
        total_sgst: totalSGST,
        total_gst: totalGST,
        total_amount: totalAmount
    };

    prefer = "return=representation";
}

// UNKNOWN ACTION


            // ===============================
            // UNKNOWN ACTION
            // ===============================

            else {

                res.writeHead(400, {
                    "Content-Type": "application/json; charset=utf-8"
                });

                res.end(JSON.stringify({
                    error: "Unknown sales action"
                }));

                return;

            }



            const result = await supabaseRequest(
                endpoint,
                method,
                requestBody,
                prefer
            );


            res.writeHead(
                result.status,
                {
                    "Content-Type":
                    "application/json; charset=utf-8"
                }
            );

            res.end(
                result.text
            );


        }catch(error){

            console.error(
                "SALES API ERROR:",
                error
            );

            res.writeHead(500,{
                "Content-Type":
                "application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                error:"Sales API error"
            }));

        }

    });

    return;
}

// ===============================
// LOGIN API
// ===============================

if (req.url === "/api/login" && req.method === "POST") {
    let body = "";

    req.on("data", chunk => {
        body += chunk;
    });

    req.on("end", async () => {
        try {
            const { email, password } = JSON.parse(body || "{}");

            const response = await fetch(
                SUPABASE_URL + "/auth/v1/token?grant_type=password",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "apikey": SUPABASE_KEY
                    },
                    body: JSON.stringify({
                        email,
                        password
                    })
                }
            );

            const data = await response.json();

            // Log successful and failed login attempts.
            try {
                const logData = {
                    user_email: email || "N/A",
                    action_type: "login",
                    status: response.ok ? "success" : "failed",
                    record_no: "N/A",
                    product_name: "N/A",
from_quantity: "N/A",
to_quantity: "N/A",
from_unit: "N/A",
to_unit: "N/A"
                };

                const logResponse = await fetch(
                    SUPABASE_URL + "/rest/v1/deletion_attempts",
                    {
                        method: "POST",
                        headers: {
                            "apikey": SUPABASE_KEY,
                            "Content-Type": "application/json",
                            "Prefer": "return=minimal"
                        },
                        body: JSON.stringify(logData)
                    }
                );

                if (!logResponse.ok) {
                    console.error(
                        "LOGIN LOG ERROR:",
                        await logResponse.text()
                    );
                }
            } catch (logError) {
                // A logging failure must not prevent login from responding.
                console.error("LOGIN LOG ERROR:", logError);
            }

            res.writeHead(response.status, {
                "Content-Type": "application/json; charset=utf-8"
            });

            res.end(JSON.stringify(data));

        } catch (error) {
            console.error("LOGIN API ERROR:", error);

            res.writeHead(500, {
                "Content-Type": "application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                error: "Server error"
            }));
        }
    });

    return;
}


// ===============================
// SIGNUP API
// ===============================

if(req.url==="/api/signup" && req.method==="POST"){

    let body="";

    req.on("data",chunk=>{
        body+=chunk;
    });

    req.on("end",async()=>{

        try{

            const {email,password,name}=JSON.parse(body);

            const response=await fetch(
                SUPABASE_URL+
                "/auth/v1/signup",
                {
                    method:"POST",

                    headers:{
                        "Content-Type":"application/json",
                        "apikey":SUPABASE_KEY
                    },

                    body:JSON.stringify({
                        email:email,
                        password:password,

                        data:{
                            full_name:name
                        }
                    })
                }
            );

            const data=await response.json();

            res.writeHead(response.status,{
                "Content-Type":"application/json; charset=utf-8"
            });

            res.end(JSON.stringify(data));

        }catch(error){

            console.error("SIGNUP API ERROR:",error);

            res.writeHead(500,{
                "Content-Type":"application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                error:"Server error"
            }));

        }

    });

    return;
}

// ===============================
// SESSION API
// ===============================

if(req.url==="/api/session" && req.method==="GET"){

    const token=req.headers.authorization;

    if(!token){

        res.writeHead(401,{
            "Content-Type":"application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error:"Unauthorized"
        }));

        return;
    }

    try{

        const response=await fetch(
            SUPABASE_URL+"/auth/v1/user",
            {
                method:"GET",

                headers:{
                    "apikey":SUPABASE_KEY,
                    "Authorization":token
                }
            }
        );

        const data=await response.json();

        res.writeHead(response.status,{
            "Content-Type":"application/json; charset=utf-8"
        });

        res.end(JSON.stringify(data));

    }catch(error){

        console.error("SESSION API ERROR:",error);

        res.writeHead(500,{
            "Content-Type":"application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            error:"Server error"
        }));

    }

    return;
}


// ===============================
// ACCOUNT ACTION API
// ===============================

if(req.url==="/api/account-action" && req.method==="POST"){

    let body="";

    req.on("data",chunk=>{
        body+=chunk;
    });

    req.on("end",async()=>{

        try{

            const data=JSON.parse(body);

            const response=await fetch(
                SUPABASE_URL+"/rest/v1/deletion_attempts",
                {
                    method:"POST",

                    headers:{
                        "apikey":SUPABASE_KEY,
                        "Content-Type":"application/json",
                        "Prefer":"return=representation"
                    },

                    body:JSON.stringify(data)
                }
            );

            const result=await response.text();

            res.writeHead(response.status,{
                "Content-Type":"application/json; charset=utf-8"
            });

            res.end(result);

        }catch(error){

            console.error("ACCOUNT ACTION API ERROR:",error);

            res.writeHead(500,{
                "Content-Type":"application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                error:"Server error"
            }));

        }

    });

    return;
}


// ===============================
// VERIFY PASSWORD API
// ===============================

if(req.url==="/api/verify-password" && req.method==="POST"){

    let body="";

    req.on("data",chunk=>{
        body+=chunk;
    });

    req.on("end",async()=>{

        try{

            const {email,password}=JSON.parse(body);

            const response=await fetch(
                SUPABASE_URL+
                "/auth/v1/token?grant_type=password",
                {
                    method:"POST",

                    headers:{
                        "Content-Type":"application/json",
                        "apikey":SUPABASE_KEY
                    },

                    body:JSON.stringify({
                        email:email,
                        password:password
                    })
                }
            );

            const data=await response.json();

            res.writeHead(response.status,{
                "Content-Type":"application/json; charset=utf-8"
            });

            res.end(JSON.stringify(data));

        }catch(error){

            console.error("VERIFY PASSWORD API ERROR:",error);

            res.writeHead(500,{
                "Content-Type":"application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                error:"Server error"
            }));

        }

    });

    return;
}

// ===============================
// LOGIN
// ===============================

if(req.url==="/"||req.url==="/login"){

require("./login.js")(
req,
res,
SUPABASE_URL,
SUPABASE_KEY
);

return;
}

// ===============================
// SIGNUP
// ===============================

if(req.url==="/signup"){

require("./signup.js")(
req,
res,
SUPABASE_URL,
SUPABASE_KEY
);

return;
}

// ===============================
// MAIN
// ===============================

if(req.url==="/main"){

try{

const files=[
"auth.js",
"images.js",
"products.js",
"buys.js",
"total-bought.js",
"sales.js",
"total-sold.js",
"profit.js",
"cart.js",
"estimated-bill.js",
"convert.js"
];

let scripts="";

files.forEach(file=>{

const filePath=path.join(__dirname,file);

scripts+=
"\n/* ===== START "+file+" ===== */\n"+
fs.readFileSync(filePath,"utf8")+
"\n/* ===== END "+file+" ===== */\n";

});

req.splitScripts=scripts;

require("./main.js")(
req,
res,
SUPABASE_URL,
SUPABASE_KEY
);

return;

}catch(error){

console.error("MAIN FILE ERROR:",error);

res.writeHead(500,{
"Content-Type":"text/plain; charset=utf-8"
});

res.end("Could not load main page.");

return;
}
}

// ===============================
// CONVERT
// ===============================

if(req.url==="/convert"){

require("./convert.js")(
    req,
    res,
    SUPABASE_URL,
    SUPABASE_KEY
);

return;
}


// ===============================
// SERVE PRODUCT IMAGES
// ===============================

if (req.method === "GET" && req.url.split("?")[0].startsWith("/images/")) {

    try {

        const requestedPath = decodeURIComponent(
            req.url.split("?")[0].slice("/images/".length)
        );

        // Only serve files directly inside the images folder.
        if (
            !requestedPath ||
            path.basename(requestedPath) !== requestedPath
        ) {
            res.writeHead(400);
            res.end("Invalid image path.");
            return;
        }

        const filePath = path.join(IMAGE_DIR, requestedPath);

        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            res.writeHead(404);
            res.end("Image not found.");
            return;
        }

        const extension = path.extname(filePath).toLowerCase();

        const contentTypes = {
            ".jpg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp",
            ".gif": "image/gif",
            ".avif": "image/avif"
        };

        if (!contentTypes[extension]) {
            res.writeHead(415);
            res.end("Unsupported image type.");
            return;
        }

        res.writeHead(200, {
            "Content-Type": contentTypes[extension],
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400"
        });

        fs.createReadStream(filePath).pipe(res);

    } catch (error) {

        res.writeHead(400);
        res.end("Invalid image request.");
    }

    return;
}


// ===============================
// JAVASCRIPT FILE REQUEST
// ===============================

const requestedFile=req.url.substring(1);

const allowedFiles=[
"auth.js",
"images.js",
"products.js",
"buys.js",
"total-bought.js",
"sales.js",
"total-sold.js",
"profit.js",
"cart.js",
"estimated-bill.js",
"convert.js"
];

if(allowedFiles.includes(requestedFile)){

try{

const file=fs.readFileSync(
path.join(__dirname,requestedFile),
"utf8"
);

res.writeHead(200,{
"Content-Type":"application/javascript; charset=utf-8"
});

res.end(file);

}catch(error){

res.writeHead(404,{
"Content-Type":"text/plain; charset=utf-8"
});

res.end("JavaScript file not found.");
}

return;
}

if (req.method === "GET" && req.url.startsWith("/api/check-image")) {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const imageUrl = url.searchParams.get("path");

    if (!imageUrl || !imageUrl.startsWith("/images/")) {
        res.writeHead(400);
        return res.end("Invalid image path");
    }

    const filename = path.basename(decodeURIComponent(imageUrl.split("?")[0]));
    const imagePath = path.join(IMAGE_DIR, filename);

    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ exists: fs.existsSync(imagePath) }));
}

// ===============================
// 404
// ===============================

res.writeHead(404,{
"Content-Type":"text/html; charset=utf-8"
});

res.end(`
<h1>404 - Page Not Found</h1>
`);

});

// ===============================
// START SERVER
// ===============================

server.listen(PORT,()=>{

console.log("Anushka Enterprises started");

console.log(
"http://localhost:"+PORT
);

});