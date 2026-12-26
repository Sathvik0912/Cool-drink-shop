module.exports=function(req,res,SUPABASE_URL,SUPABASE_KEY){ 
 
res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}); 
 
res.end(`<!DOCTYPE html> 
<html> 
<head> 
<meta charset="UTF-8"> 
<meta name="viewport" content="width=device-width, initial-scale=1.0"> 
<title>Anushka Enterprises</title> 
 
<style> 
 
*{box-sizing:border-box} 
 
body{ 
margin:0; 
font-family:Arial,sans-serif; 
background:#f5f6fa 
} 
 
header{ 
height:70px; 
background:#111827; 
color:white; 
display:flex; 
align-items:center; 
padding:0 30px; 
position:fixed; 
top:0; 
left:0; 
right:0; 
z-index:1000; 
box-shadow:0 2px 8px rgba(0,0,0,.18) 
} 
 
.logo{ 
font-size:22px; 
font-weight:bold; 
margin-right:40px 
} 
 
nav{ 
display:flex; 
gap:8px 
} 
 
nav button{ 
background:transparent; 
border:none; 
color:#d1d5db; 
font-size:16px; 
cursor:pointer; 
padding:10px 14px; 
border-radius:7px 
} 
 
nav button:hover{ 
background:#374151; 
color:white 
} 
 
nav button.active{ 
background:#2563eb; 
color:white; 
box-shadow:0 2px 6px rgba(37,99,235,.35) 
} 
 
nav button:active{ 
transform:scale(.94) 
} 
 
.user-area{ 
margin-left:auto; 
display:flex; 
align-items:center; 
gap:15px 
} 
 
.logout{ 
background:#dc2626; 
color:white; 
border:none; 
padding:9px 15px; 
border-radius:6px; 
cursor:pointer 
} 
 
.logout:hover{ 
background:#b91c1c 
} 
 
.container{ 
padding:100px 30px 30px 
} 
 
.section{ 
display:none 
} 
 
.section.active{ 
display:block 
} 
 
.section-header{ 
display:flex; 
justify-content:space-between; 
align-items:center; 
margin-bottom:25px 
} 
 
.section-header h1{ 
margin:0 
} 
 
.add-button{ 
background:#2563eb; 
color:white; 
border:none; 
padding:11px 18px; 
border-radius:7px; 
cursor:pointer 
} 
 
.add-button:hover{ 
background:#1d4ed8 
} 
 
body.modal-open{ 
overflow:hidden 
} 
 
body.modal-open::before {
    content: "";
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,.45);
    z-index: 1999;
    pointer-events: auto;
}

 
.form-box, 
.edit-form{ 
background:white; 
padding:22px; 
border-radius:12px; 
width:420px; 
max-width:calc(100vw - 30px); 
position:fixed; 
top:50%; 
left:50%; 
transform:translate(-50%,-50%); 
z-index:2000; 
box-shadow:0 15px 40px rgba(0,0,0,.25); 
display:none 
} 
 

.form-box h3, 
.edit-form h3{ 
margin-top:0; 
margin-bottom:18px 
} 
 
.form-box input, 
.form-box select, 
.edit-form input, 
.edit-form select{ 
width:100%; 
padding:11px; 
margin-bottom:12px; 
border:1px solid #d1d5db; 
border-radius:6px; 
font-size:14px 
} 
 
.form-box label, 
.edit-form label{ 
display:block; 
font-size:13px; 
font-weight:600; 
color:#374151; 
margin-bottom:5px 
} 
 
.form-box input:focus, 
.form-box select:focus, 
.edit-form input:focus, 
.edit-form select:focus{ 
outline:none; 
border-color:#2563eb 
} 
 
.form-box button:not(.modal-close){ 
background:#16a34a; 
color:white; 
border:none; 
padding:10px 18px; 
border-radius:6px; 
cursor:pointer 
} 
 
.edit-form button:not(.modal-close){ 
background:#2563eb; 
color:white; 
border:none; 
padding:10px 18px; 
border-radius:6px; 
cursor:pointer 
} 
 
.form-box button:not(.modal-close):hover{ 
background:#15803d 
} 
 
.edit-form button:not(.modal-close):hover{ 
background:#1d4ed8 
} 
 
.cancel-button{ 
background:#6b7280!important; 
margin-left:8px 
} 
 
.cancel-button:hover{ 
background:#4b5563!important 
} 
 
.modal-close{ 
position:absolute; 
top:10px; 
right:12px; 
width:32px; 
height:32px; 
border:none; 
border-radius:50%; 
background:transparent; 
color:#6b7280; 
font-size:22px; 
cursor:pointer 
} 
 
.modal-close:hover{ 
background:#fee2e2; 
color:#dc2626 
} 
 
 
/* PRODUCT CARDS */ 
 
.products-grid{ 
display:grid; 
grid-template-columns:repeat(3,1fr); 
gap:20px 
} 
 
.product-card{ 
background:white; 
padding:20px; 
border-radius:10px; 
box-shadow:0 2px 8px rgba(0,0,0,.08); 
position:relative; 
cursor:pointer; 
transition:none 
} 
 
.product-card.stock-alert {
    border: 2px solid #ef4444 !important;
    box-shadow: 0 0 10px rgba(255, 0, 0, 0.65),
                0 0 20px rgba(255, 0, 0, 0.3) !important;
}
 
.product-card h3{ 
margin-top:0 
} 
 
.product-stock{ 
color:#555; 
line-height:1.8 
} 
 
.product-actions{ 
position:absolute; 
right:15px; 
top:15px 
} 
 
.product-actions button, 
.table-actions button{ 
border:none; 
background:transparent; 
cursor:pointer; 
font-size:18px; 
padding:4px 6px 
} 

/* CUSTOMER CARD ACTION BUTTONS */
.customer-card .product-actions {
    position: absolute;
    right: 15px;
    top: 15px;
    display: flex;
    gap: 4px;
}

.customer-card .product-actions button {
    border: none;
    background: transparent;
    cursor: pointer;
    font-size: 18px;
    padding: 4px 6px;
    border-radius: 5px;
}

.customer-card .product-actions button:hover {
    transform: scale(1.15);
    background: #f3f4f6;
}

.customer-card .product-actions .edit-btn:hover {
    background: #dbeafe !important;
}

.customer-card .product-actions .delete-btn:hover {
    background: #fee2e2 !important;
}

.customer-card {
    padding-top: 45px;
}

 
.product-actions button:hover, 
.table-actions button:hover{ 
transform:scale(1.15); 
background:#f3f4f6; 
border-radius:5px 
} 

 
.edit-btn:hover{ 
background:#dbeafe!important 
} 
 
.delete-btn:hover{ 
background:#fee2e2!important 
} 
 
.product-search{ 
margin-bottom:20px 
} 
 
.product-search input{ 
width:300px; 
padding:10px 12px; 
border:1px solid #d1d5db; 
border-radius:7px; 
font-size:14px 
} 
 
.sales-table{ 
width:100%; 
border-collapse:collapse; 
background:white; 
border-radius:8px; 
overflow:hidden 
} 
 
.sales-table th, 
.sales-table td{ 
padding:13px; 
border-bottom:1px solid #e5e7eb; 
text-align:left 
} 
 
.sales-table th{ 
background:#111827; 
color:white 
} 
 
.sales-table tr:hover{ 
background:#f9fafb 
} 
 
.table-actions{ 
display:flex; 
gap:8px; 
align-items:center 
} 
 
.message{ 
display:none 
} 
 
.popup-message{ 
position:fixed; 
top:50%; 
left:50%; 
transform:translate(-50%,-50%); 
background:white; 
width:380px; 
max-width:calc(100vw - 30px); 
padding:25px; 
border-radius:12px; 
box-shadow:0 15px 45px rgba(0,0,0,.3); 
z-index:10001; 
text-align:center; 
font-size:16px 
} 
 
.popup-message p{ 
margin:0 0 20px; 
line-height:1.5 
} 
 
.popup-message button{ 
background:#2563eb; 
color:white; 
border:none; 
padding:9px 25px; 
border-radius:6px; 
font-size:14px; 
cursor:pointer 
} 
 
.popup-message button:hover{ 
background:#1d4ed8 
} 
 
.popup-overlay{ 
position:fixed; 
inset:0; 
background:rgba(0,0,0,.45); 
z-index:10000 
} 
 
.refresh-status{ 
font-size:12px; 
color:#777; 
margin-top:10px 
} 
 
.date-filter{ 
display:flex; 
gap:15px; 
align-items:center; 
margin-bottom:20px 
} 
 
.date-filter label{ 
font-size:14px; 
color:#374151 
} 
 
.date-filter input{ 
padding:8px; 
margin-left:5px; 
border:1px solid #d1d5db; 
border-radius:6px; 
font-size:14px 
} 
 
.all-time{ 
background:#374151; 
color:white; 
border:none; 
padding:8px 14px; 
border-radius:6px; 
cursor:pointer; 
font-size:14px 
} 
 
.all-time:hover{ 
background:#111827 
} 
 
.all-time.active{ 
background:#2563eb 
} 
 
 
/* CART TABLE */ 
 

/* CART TABLE */

#cartSection .sales-table th:nth-child(1),
#cartSection .sales-table td:nth-child(1) {
    width: 30%;
}

#cartSection .sales-table th:nth-child(2),
#cartSection .sales-table td:nth-child(2) {
    width: 15%;
}

#cartSection .sales-table th:nth-child(3),
#cartSection .sales-table td:nth-child(3) {
    width: 15%;
}

#cartSection .sales-table th:nth-child(4),
#cartSection .sales-table td:nth-child(4) {
    width: 20%;
    overflow-wrap: anywhere;
}

#cartSection .sales-table th:nth-child(5),
#cartSection .sales-table td:nth-child(5) {
    width: 20%;
}

.customer-card {
    min-height: 150px;
}

.customer-card h3,
.customer-card p {
    overflow-wrap: anywhere;
}

.customer-card h3 {
    margin-bottom: 12px;
}

.customer-card p {
    margin: 7px 0;
    color: #4b5563;
}

.cart-header-actions {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

@media (max-width: 600px) {
    .cart-header {
        align-items: flex-start;
        flex-direction: column;
        gap: 15px;
    }

    .cart-header-actions {
        width: 100%;
        justify-content: flex-start;
    }
}

 
 
.password-input{ 
width:100%; 
padding:11px; 
border:1px solid #d1d5db; 
border-radius:6px; 
font-size:14px; 
margin-bottom:15px 
} 
 
.password-input:focus{ 
outline:none; 
border-color:#2563eb 
} 
 
.password-buttons{ 
display:flex; 
justify-content:center; 
gap:8px 
} 
 
.password-buttons button{ 
background:#2563eb; 
color:white; 
border:none; 
padding:9px 20px; 
border-radius:6px; 
font-size:14px; 
cursor:pointer 
} 
 
.password-buttons button:hover{ 
background:#1d4ed8 
} 
 
.password-buttons .password-cancel{ 
background:#6b7280 
} 
 
.password-buttons .password-cancel:hover{ 
background:#4b5563 
} 
 
.cart-page{ 
background:white; 
padding:30px; 
border-radius:12px; 
box-shadow:0 2px 8px rgba(0,0,0,.08); 
position:relative; 
min-height:150px 
} 
 
#cartTotalCost{ 
position:fixed; 
right:30px; 
bottom:20px; 
font-size:18px; 
font-weight:bold; 
z-index:100 
} 
 
.cart-page h1{ 
margin:0 
} 
 
.cart-add-button{ 
float:right; 
background:#2563eb; 
color:white; 
border:none; 
padding:11px 18px; 
border-radius:7px; 
cursor:pointer; 
font-size:14px 
} 
 
.cart-add-button:hover{ 
background:#1d4ed8 
} 
 
@media(max-width:900px){ 
 
.products-grid{ 
grid-template-columns:repeat(2,1fr) 
} 
 
} 
 
@media(max-width:700px){ 
 
header{ 
padding:0 10px 
} 
 
.logo{ 
font-size:18px; 
margin-right:10px 
} 
 
nav{ 
gap:3px 
} 
 
nav button{ 
font-size:13px; 
padding:8px 7px 
} 
 
.user-area{ 
gap:5px 
} 
 
#userName{ 
display:none 
} 
 
.date-filter{ 
flex-wrap:wrap 
} 
 
} 
 
@media(max-width:600px){ 
 
.products-grid{ 
grid-template-columns:1fr 
} 
 
header{ 
padding:0 8px 
} 
 
.logo{ 
font-size:16px; 
margin-right:5px 
} 
 
nav button{ 
font-size:11px; 
padding:7px 5px 
} 
 
.container{ 
padding:95px 15px 30px 
} 
 
.sales-table{ 
display:block; 
overflow-x:auto 
} 
 
.form-box, 
.edit-form{ 
width:calc(100vw - 30px); 
max-height:calc(100vh - 30px); 
overflow-y:auto 
} 
 
.product-search input{ 
width:100% 
} 
 
} 



#editUnitModal h3{
    display:block !important;
    width:100% !important;
    margin:0 0 15px 0 !important;
}

#editUnitModal label{
    display:block !important;
    width:100% !important;
    margin:12px 0 6px 0 !important;
}

#editUnitModal select,
#editUnitModal input{
    display:block !important;
    width:100% !important;
    height:42px !important;
    margin:0 !important;
    padding:8px 12px !important;
    box-sizing:border-box !important;
}

#editUnitModal button:not(.modal-close){
    display:block !important;
    width:100% !important;
    height:42px !important;
    margin:12px 0 0 0 !important;
    padding:0 !important;
    box-sizing:border-box !important;
}

#editUnitModal .cancel-button{
    margin-left:0 !important;
}

/* Center Add Product and Update Product buttons */
.form-box button,
.edit-form button {
    display: block;
    margin-left: auto;
    margin-right: auto;
}


/* ESTIMATED BILL */

/* INVOICE NUMBER SEARCH */

.invoice-search-box {
    margin-top: 15px;
    margin-bottom: 15px;
}

#invoiceNumberSearch {
    width: 100%;
    max-width: 400px;
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 7px;
    font-size: 14px;
    background: white;
}

#invoiceNumberSearch:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
}

/* ESTIMATED BILL */

.estimated-bill-controls {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    margin-bottom: 22px;
}

.estimated-bill-controls label {
    font-weight: 600;
}

.estimated-bill-controls select {
    min-width: 240px;
    max-width: 100%;
    padding: 10px;
    border: 1px solid #d1d5db;
    border-radius: 7px;
    background: white;
    font-size: 14px;
}

.estimated-bill-note {
    width: 100%;
    margin: 0;
    color: #6b7280;
    font-size: 13px;
}

.estimated-bill-preview {
    margin-top: 22px;
}

.estimated-bill-paper {
    background: white;
    padding: 30px;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0,0,0,.08);
}

.estimated-bill-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 25px;
    padding-bottom: 20px;
    border-bottom: 1px solid #d1d5db;
}

.estimated-bill-company {
    flex: 1;
    min-width: 0;
}

.estimated-bill-company h2 {
    margin: 0;
    font-size: 23px;
    overflow-wrap: anywhere;
}

.estimated-bill-customer {
    width: 42%;
    text-align: right;
    overflow-wrap: anywhere;
}

.estimated-bill-customer p {
    margin: 4px 0;
    line-height: 1.5;
}

.estimated-bill-heading {
    margin: 22px 0;
    text-align: center;
}

.estimated-bill-heading h3 {
    margin: 0 0 10px;
    font-size: 21px;
}

.estimated-bill-heading p {
    margin: 5px 0;
    color: #374151;
}


.estimated-bill-items {
    width: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 0;
    border: 1px solid #d1d5db;
    border-radius: 10px;
    overflow: hidden;
    background: white;
}


.estimated-bill-table-wrapper {
    width: 100%;
    overflow-x: auto;
    border: 1px solid #d1d5db;
    border-radius: 10px;
    background: white;
    -webkit-overflow-scrolling: touch;
}

.estimated-bill-items {
    width: 100%;
    min-width: 520px;
    table-layout: fixed;
    border: none;
    border-collapse: separate;
    border-spacing: 0;
    border-radius: 0;
    overflow: visible;
    background: white;
}

.estimated-bill-items th,
.estimated-bill-items td {
    padding: 10px;
    border-right: 1px solid #d1d5db;
    border-bottom: 1px solid #d1d5db;
    overflow-wrap: anywhere;
}

.estimated-bill-items th:last-child,
.estimated-bill-items td:last-child {
    border-right: none;
}

.estimated-bill-items tbody tr:last-child td {
    border-bottom: none;
}


.estimated-bill-items th,
.estimated-bill-items td {
    overflow-wrap: anywhere;
    word-break: normal;
    padding: 10px;
    border-right: 1px solid #d1d5db;
    border-bottom: 1px solid #d1d5db;
}

.estimated-bill-items th:last-child,
.estimated-bill-items td:last-child {
    border-right: none;
}

.estimated-bill-items tbody tr:last-child td {
    border-bottom: none;
}

.estimated-bill-items thead tr:first-child th:first-child {
    border-top-left-radius: 9px;
}

.estimated-bill-items thead tr:first-child th:last-child {
    border-top-right-radius: 9px;
}

.estimated-bill-items tbody tr:last-child td:first-child {
    border-bottom-left-radius: 9px;
}

.estimated-bill-items tbody tr:last-child td:last-child {
    border-bottom-right-radius: 9px;
}

.estimated-bill-items th:nth-child(1),
.estimated-bill-items td:nth-child(1) {
    width: 34%;
}

.estimated-bill-items th:nth-child(2),
.estimated-bill-items td:nth-child(2) {
    width: 17%;
}

.estimated-bill-items th:nth-child(3),
.estimated-bill-items td:nth-child(3) {
    width: 29%;
}

.estimated-bill-items th:nth-child(4),
.estimated-bill-items td:nth-child(4) {
    width: 20%;
}


.estimated-bill-totals {
    margin-top: 22px;
    text-align: right;
}

.estimated-bill-totals p {
    margin-bottom: 8px;
}

.estimated-bill-total-unit {
    display: inline-block;
    margin: 0 0 6px 10px;
    color: #374151;
}

.estimated-bill-totals h3 {
    margin-top: 18px;
    font-size: 21px;
}

.estimated-bill-actions {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 25px;
}

.estimated-bill-actions button:disabled {
    opacity: .6;
    cursor: not-allowed;
}

@media(max-width:600px) {
    .estimated-bill-paper {
        padding: 15px;
    }

    .estimated-bill-top {
        flex-direction: column;
    }

    .estimated-bill-customer {
        width: 100%;
        text-align: left;
    }

    .estimated-bill-company h2 {
        font-size: 20px;
    }

    .estimated-bill-items th,
    .estimated-bill-items td {
        padding: 9px;
        font-size: 12px;
    }

    .estimated-bill-actions {
        justify-content: flex-start;
    }
}


</style> 
</head> 
 
<body> 
 
<header> 
 
<div class="logo">Anushka Enterprises</div> 
 
<nav> 
 
<button id="navProducts" class="active" onclick="showSection('products')"> 
Products 
</button> 
 
<button id="navBuy" onclick="showSection('buy')"> 
Buy 
</button> 
 
<button id="navTotalBuy" onclick="showSection('totalBuy')"> 
Total Bought 
</button> 
 
<button id="navSales" onclick="showSection('sales')"> 
Sales 
</button> 
 
<button id="navTotalSold" onclick="showSection('totalSold')"> 
Total Sold 
</button> 
 
<button id="navProfitMargin" onclick="showSection('profitMargin')"> 
Profit % 
</button> 
 
<button id="navCart" onclick="openCart()"> 
🛒 Cart 
</button> 

<button id="navEstimatedBill" onclick="showSection('estimatedBill')">
    Billing
</button>
 
<button id="navConvert" onclick="showSection('convert')">
    Convert
</button>


</nav> 
 
<div class="user-area"> 
 
<span id="userName"></span> 
 
<button class="logout" onclick="logout()"> 
Logout 
</button> 
 
</div> 
 
</header> 
 
 
<div class="container"> 
 
 
<section id="productsSection" class="section active"> 
 
<div class="section-header"> 
 
<h1>Products</h1> 
 


<button class="add-button" onclick="toggleAddProduct()">
    + Add Product
</button>
 
</div> 
 
<div class="product-search"> 
 
<input 
id="productSearch" 
type="text" 
placeholder="Search Product" 
oninput="searchProducts()" 
> 
 
</div> 
 
<div 
id="productsGrid" 
class="products-grid" 
></div> 
 
</section> 
 
 
<section id="buySection" class="section"> 
 
<div class="section-header"> 
 
<h1>Buy</h1> 
 
<button 
class="add-button" 
onclick="toggleAddBuy()" 
> 
+ Add Purchase 
</button> 
 
</div> 
 
<div class="date-filter"> 
 
<label> 
From 
<input 
id="buyFromDate" 
type="date" 
onchange="dateBuyFilterChanged()" 
> 
</label> 
 
<label> 
To 
<input 
id="buyToDate" 
type="date" 
onchange="dateBuyFilterChanged()" 
> 
</label> 
 
<button 
id="buyAllTime" 
class="all-time" 
onclick="setBuyAllTime()" 
> 
All Time 
</button> 
 
</div> 
 
<table class="sales-table"> 
 
<thead> 
 
<tr> 
 
<th>Buy No</th> 
<th>Product</th> 
<th>Unit</th> 
<th>Quantity</th> 
<th>Total Cost</th> 
<th>Date</th> 
<th>Actions</th> 
 
</tr> 
 
</thead> 
 
<tbody id="buyBody"></tbody> 
 
</table> 
 
</section> 
 
 
<section id="totalBuySection" class="section"> 
 
<div class="section-header"> 
 
<h1>Total Bought</h1> 
 
</div> 
 
<table class="sales-table"> 
 
<thead> 
 
<tr> 
 
<th>Product</th> 
<th>Unit</th> 
<th>Total Quantity</th> 
<th>Total Cost</th> 
 
</tr> 
 
</thead> 
 
<tbody id="totalBuyBody"></tbody> 
 
</table> 
 
</section> 
 

<section id="convertSection" class="section">

<div class="section-header">

<h1>Convert</h1>

<button
class="add-button"
onclick="toggleAddConversion()"
>
+ Add Conversion
</button>

</div>

<table class="sales-table">

<thead>

<tr>

<th>Conversion No</th>
<th>Product</th>
<th>From</th>
<th>To</th>
<th>Date</th>
<th>Actions</th>


</tr>

</thead>

<tbody id="conversionBody"></tbody>

</table>

</section>
 
<section id="salesSection" class="section"> 
 
<div class="section-header"> 
 
<h1>Sales</h1> 
 
<button 
class="add-button" 
onclick="toggleAddSale()" 
> 
+ Add Sale 
</button> 
 
</div> 
 
<div class="date-filter"> 
 
<label> 
From 
<input 
id="filterFromDate" 
type="date" 
onchange="dateFilterChanged()" 
> 
</label> 
 
<label> 
To 
<input 
id="filterToDate" 
type="date" 
onchange="dateFilterChanged()" 
> 
</label> 
 
<button 
id="salesAllTime" 
class="all-time" 
onclick="setSalesAllTime()" 
> 
All Time 
</button> 
 
</div> 
 
<table class="sales-table"> 
 
<thead> 
 
<tr> 
 
<th>Sale No</th> 
<th>Item</th> 
<th>Unit</th> 
<th>Quantity</th> 
<th>Cost</th> 
<th>Sold To</th> 
<th>Date</th> 
<th>Time</th>
<th>Actions</th> 
 
</tr> 
 
</thead> 
 
<tbody id="salesBody"></tbody> 
 
</table> 
 
</section> 
 
 
<section id="totalSoldSection" class="section"> 
 
<div class="section-header"> 
 
<h1>Total Sold</h1> 
 
</div> 
 
<table class="sales-table"> 
 
<thead> 
 
<tr> 
 
<th>Product</th> 
<th>Unit</th> 
<th>Total Quantity</th> 
<th>Total Sales</th> 
 
</tr> 
 
</thead> 
 
<tbody id="totalSoldBody"></tbody> 
 
</table> 
 
</section> 
 
 
<section id="profitMarginSection" class="section"> 
 
<div class="section-header"> 
 
<h1>Profit %</h1> 
 
</div> 
 
<table class="sales-table"> 
 
<thead> 
 
<tr> 
 
<th>Product</th> 
<th>Unit</th> 
<th>Units Bought</th> 
<th>Buy Cost</th> 
<th>Units Sold</th> 
<th>Revenue</th> 
<th>Profit</th> 
<th>Profit %</th> 
 
</tr> 
 
</thead> 
 
<tbody id="profitMarginBody"></tbody> 
 
</table> 
 
</section> 
 
 

<section id="cartSection" class="section">

    <!-- CUSTOMER SELECTION PAGE -->
    <div id="customerSelectionView">

        <div class="section-header">
            <h1>Customers</h1>

            <button
                class="add-button"
                onclick="openAddCustomerCart()"
            >
                + Add a Customer
            </button>
        </div>

        <div id="customerCards" class="products-grid">
            <p>Loading customers...</p>
        </div>

    </div>


    <!-- SELECTED CUSTOMER'S CART -->
    <div id="customerCartView" style="display:none;">

        <div class="section-header cart-header">

            <h1 id="selectedCustomerHeading">Customer Cart</h1>

            <div class="cart-header-actions">

                <button
                    class="add-button"
                    onclick="showCustomerSelection()"
                >
                    ← Customers
                </button>

                <button
                    class="add-button"
                    onclick="clearCart()"
                >
                    Clear Cart
                </button>

                <button
                    class="add-button"
                    onclick="toggleAddCart()"
                >
                    + Add Item to Cart
                </button>

            </div>

        </div>

        <table class="sales-table">

            <thead>
                <tr>
                    <th>Product</th>
                    <th>Unit</th>
                    <th>Quantity</th>
                    <th>Cost</th>
                    <th>Actions</th>
                </tr>
            </thead>

            <tbody id="cartBody"></tbody>

        </table>

        <div id="cartTotalCost">
            Total Cost: ₹0.00
        </div>

    </div>

</section>

<!-- ESTIMATED BILL SECTION -->
<section id="estimatedBillSection" class="section">

    <div class="section-header">
        <h1>Estimated Bill</h1>

       <button
    class="add-button"
    onclick="loadEstimatedBillPage(true)"
>
    Refresh
</button>
    </div>

    <div class="cart-page estimated-bill-controls">

        <label for="estimatedBillCustomer">
            Select Customer
        </label>

        <select id="estimatedBillCustomer">
            <option value="">Loading customers...</option>
        </select>

       
        <button
            class="add-button"
            onclick="previewEstimatedBill()"
        >
            Estimated Bill
        </button>

        <button
            class="add-button"
            onclick="previewInvoice()"
        >
            Invoice
        </button>


        <p class="estimated-bill-note">
            The bill will use the selected customer's currently saved cart.
        </p>
    </div>

    <div
        id="estimatedBillPreview"
        class="estimated-bill-preview"
        style="display:none;"
    ></div>

    <div class="cart-page" style="margin-top:25px;">

        <h2>Saved Estimated Bills/Invoice</h2>

<div class="invoice-search-box">
    <input
        id="invoiceNumberSearch"
        type="search"
        placeholder="🔍 Search by invoice number..."
        oninput="filterInvoicesByNumber()"
        autocomplete="off"
    >
</div>

<div style="overflow-x:auto;margin-top:15px;">
            <table class="sales-table">

                <thead>
                    <tr>
                        <th>Bill No</th>
                        <th>Invoice No</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Total Amount</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody id="estimatedBillsBody">
    <tr>
        <td colspan="6">Loading saved bills...</td>
    </tr>
</tbody>

            </table>

        </div>

    </div>

</section>

</div>
 
 
<!-- ADD PRODUCT -->

<div
id="addProductForm"
class="form-box"
>

<button
class="modal-close"
onclick="closeAddProduct()"
>
×
</button>

<h3>Add Product</h3>

<label for="productName">
Product Name
</label>

<input
id="productName"
type="text"
placeholder="Product Name"
>



<!-- PRODUCT IMAGE PICKER -->
<div id="addProductImagePicker"></div>

<button onclick="addProduct()">
Add Product
</button>

</div>


<!-- EDIT PRODUCT -->

<div
id="editProductForm"
class="edit-form"
>

<button
class="modal-close"
onclick="cancelEditProduct()"
>
×
</button>

<h3>Edit Product</h3>

<input
id="editProductOriginalName"
type="hidden"
>

<label for="editProductName">
Product Name
</label>

<input
id="editProductName"
type="text"
placeholder="Product Name"
>

<!-- PRODUCT IMAGE PICKER -->
<div id="editProductImagePicker"></div>

<button onclick="updateProduct()">
Update Product
</button>

</div>


 
 
<!-- PRODUCT COST --> 
 
<div 
id="productCostForm" 
class="form-box" 
> 
 
<button 
class="modal-close" 
onclick="closeProductCost()" 
> 
× 
</button> 
 
<h3>Product Cost</h3> 
 
<input 
id="productCostProduct" 
type="hidden" 
> 
 
<label> 
Product 
</label> 
 
<input 
id="productCostProductDisplay" 
type="text" 
disabled 
> 
 
<label for="productCostUnit"> 
Unit 
</label> 
 
<select 
id="productCostUnit" 
onchange="productCostUnitChanged()" 
> 
 
<option value=""> 
Select Unit 
</option> 
 
</select> 
 

<label for="productUnitCost">Cost</label>
<input id="productUnitCost" type="number" min="0" step="0.01" placeholder="Cost">

<label for="productUnitMRP">MRP</label>
<input id="productUnitMRP" type="number" min="0" step="0.01" placeholder="MRP">

<label for="productUnitGST">GST (%)</label>
<input id="productUnitGST" type="number" min="0" max="100" step="0.01" placeholder="GST percentage">

<button onclick="saveProductUnitCost()">Save Cost, MRP &amp; GST</button>

 
</div> 



<!-- STOCK ALERT -->

<div id="productAlertForm" class="form-box">

    <button
        type="button"
        class="modal-close"
        onclick="closeProductAlert()"
    >×</button>

    <h3>Stock Alert</h3>

    <input id="productAlertProduct" type="hidden">

    <label for="productAlertProductDisplay">Product</label>
    <input
        id="productAlertProductDisplay"
        type="text"
        disabled
    >

    <label for="productAlertUnit">Unit</label>
    <select id="productAlertUnit" onchange="productAlertUnitChanged()">
        <option value="">Select Unit</option>
    </select>

    <label for="productUnitAlert">Alert</label>
    <input
        id="productUnitAlert"
        type="number"
        min="0"
        step="any"
        placeholder="Enter stock alert quantity"
    >

    <button type="button" onclick="saveProductUnitAlert()">
        Save Alert
    </button>

</div>

 
 
<!-- ADD BUY --> 
 
<div 
id="addBuyForm" 
class="form-box" 
> 
 
<button 
class="modal-close" 
onclick="closeAddBuy()" 
> 
× 
</button> 
 
<h3>Add Purchase</h3> 
 
<label for="buyProduct"> 
Product 
</label> 
 
<select id="buyProduct"> 
 
<option value=""> 
Select Product 
</option> 
 
</select> 
 
<label for="buyUnit"> 
Unit 
</label> 
 
<select id="buyUnit"> 
 
<option value=""> 
Select Unit 
</option> 
 
</select> 
 
<label for="buyQuantity"> 
Quantity 
</label> 
 
<input 
id="buyQuantity" 
type="number" 
min="1" 
placeholder="Quantity" 
> 
 
<label for="buyCost"> 
Total Cost 
</label> 
 
<input 
id="buyCost" 
type="number" 
min="0" 
step="0.01" 
placeholder="Total Cost" 
> 
 
<button onclick="addBuy()"> 
Add Purchase 
</button> 
 
</div> 
 
 
<!-- EDIT BUY --> 
 
<div 
id="editBuyForm" 
class="edit-form" 
> 
 
<button 
class="modal-close" 
onclick="cancelEditBuy()" 
> 
× 
</button> 
 
<h3>Edit Purchase</h3> 
 
<input 
id="editBuyNo" 
type="hidden" 
> 
 
<label for="editBuyProduct"> 
Product 
</label> 
 
<select id="editBuyProduct"> 
 
<option value=""> 
Select Product 
</option> 
 
</select> 
 
<label for="editBuyUnit"> 
Unit 
</label> 
 
<select id="editBuyUnit"> 
 
<option value=""> 
Select Unit 
</option> 
 
</select> 
 
<label for="editBuyQuantity"> 
Quantity 
</label> 
 
<input 
id="editBuyQuantity" 
type="number" 
min="1" 
placeholder="Quantity" 
> 
 
<label for="editBuyCost"> 
Total Cost 
</label> 
 
<input 
id="editBuyCost" 
type="number" 
min="0" 
step="0.01" 
placeholder="Total Cost" 
> 
 
<label for="editBuyDate"> 
Date 
</label> 
 
<input
    id="editBuyDate"
    type="date"
    onkeydown="return false"
    onfocus="this.blur()"
>
 
<button onclick="updateBuy()"> 
Update Purchase 
</button> 
 

 
</div> 
 
 
<!-- ADD SALE --> 
 
<div 
id="addSaleForm" 
class="form-box" 
> 
 
<button 
class="modal-close" 
onclick="closeAddSale()" 
> 
× 
</button> 
 
<h3>Add Sale</h3> 
 
<label for="saleProduct"> 
Product 
</label> 
 
<select id="saleProduct"> 
 
<option value=""> 
Select Product 
</option> 
 
</select> 
 
<label for="saleUnit"> 
Unit 
</label> 
 
<select id="saleUnit"> 
 
<option value=""> 
Select Unit 
</option> 
 
</select> 
 
<label for="saleQuantity"> 
Quantity 
</label> 
 
<input 
id="saleQuantity" 
type="number" 
min="1" 
placeholder="Quantity" 
oninput="saleQuantityChanged()" 
> 
 
<label 
style="display:flex;align-items:center;gap:8px;margin-bottom:12px;" 
> 
 
<input 
id="manualSaleCost" 
type="checkbox" 
onchange="toggleManualSaleCost()" 
style="width:auto;margin:0;" 
> 
 
<span> 
Enter Cost Manually 
</span> 
 
</label> 
 
<label for="saleCost"> 
Cost 
</label> 
 
<input 
id="saleCost" 
type="number" 
min="0" 
step="0.01" 
placeholder="Cost" 
disabled 
> 
 
<label for="soldTo"> 
Sold To 
</label> 
 
<input 
id="soldTo" 
type="text" 
placeholder="Sold To" 
> 
 

 
<button onclick="addSale()"> 
Add Sale 
</button> 
 
</div> 
 
 
<!-- EDIT SALE --> 
 
<div 
id="editSaleForm" 
class="edit-form" 
> 
 
<button 
class="modal-close" 
onclick="cancelEditSale()" 
> 
× 
</button> 
 
<h3>Edit Sale</h3> 
 
<input 
id="editSaleNo" 
type="hidden" 
> 
 
<label for="editSaleProduct"> 
Product 
</label> 
 
<select id="editSaleProduct"> 
 
<option value=""> 
Select Product 
</option> 
 
</select> 
 
<label for="editSaleUnit"> 
Unit 
</label> 
 
<select id="editSaleUnit"> 
 
<option value=""> 
Select Unit 
</option> 
 
</select> 
 
<label for="editSaleQuantity"> 
Quantity 
</label> 
 
<input 
id="editSaleQuantity" 
type="number" 
min="1" 
placeholder="Quantity" 
oninput="editSaleQuantityChanged()" 
> 
 
<label 
style="display:flex;align-items:center;gap:8px;margin-bottom:12px;" 
> 
 
<input 
id="editManualSaleCost" 
type="checkbox" 
onchange="toggleEditManualSaleCost()" 
style="width:auto;margin:0;" 
> 
 
<span> 
Enter Cost Manually 
</span> 
 
</label> 
 
<label for="editSaleCost"> 
Cost 
</label> 
 
<input 
id="editSaleCost" 
type="number" 
min="0" 
step="0.01" 
placeholder="Cost" 
disabled 
> 
 
<label for="editSoldTo"> 
Sold To 
</label> 
 
<input 
id="editSoldTo" 
type="text" 
placeholder="Sold To" 
> 
 
<label for="editSoldDate"> 
Date 
</label> 
 
<input
    id="editSoldDate"
    type="date"
    onkeydown="return false"
    onfocus="this.blur()"
>
 
<button onclick="updateSale()"> 
Update Sale 
</button> 
 
 
 
</div> 
 
 

<!-- ADD CART -->

<div id="addCartForm" class="form-box">

    <button
        class="modal-close"
        onclick="closeAddCart()"
    >
        ×
    </button>

    <h3>Add Item to Cart</h3>

    <label for="cartProduct">Product</label>
    <select id="cartProduct" onchange="cartProductChanged()">
        <option value="">Select Product</option>
    </select>

    <label for="cartUnit">Unit</label>
    <select id="cartUnit" onchange="cartProductChanged()">
        <option value="">Select Unit</option>
    </select>

    <label for="cartQuantity">Quantity</label>
    <input
        id="cartQuantity"
        oninput="cartQuantityChanged()"
        type="number"
        min="1"
        placeholder="Quantity"
    >

    <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
        <input
            id="manualCartCost"
            type="checkbox"
            onchange="toggleManualCartCost()"
            style="width:auto;margin:0;"
        >
        <span>Manual Cost</span>
    </label>

    <label for="cartCost">Cost</label>
    <input
        id="cartCost"
        type="number"
        min="0"
        step="0.01"
        placeholder="Cost"
        disabled
    >

    <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
        <input
            id="manualCartGST"
            type="checkbox"
            onchange="toggleManualCartGST()"
            style="width:auto;margin:0;"
        >
        <span>Manual GST (%)</span>
    </label>

    <label for="cartGST">GST (%)</label>
    <input
        id="cartGST"
        type="number"
        min="0"
        max="100"
        step="0.01"
        placeholder="GST percentage"
        disabled
    >

    <button onclick="addCartItem()">
        Add to Cart
    </button>

</div>


<!-- EDIT CART -->

<div id="editCartForm" class="edit-form">

    <button
        class="modal-close"
        onclick="cancelEditCart()"
    >
        ×
    </button>

    <h3>Edit Cart Item</h3>

    <input id="editCartId" type="hidden">

    <label for="editCartProduct">Product</label>
    <select id="editCartProduct" onchange="editCartProductChanged()">
        <option value="">Select Product</option>
    </select>

    <label for="editCartUnit">Unit</label>
    <select id="editCartUnit" onchange="editCartProductChanged()">
        <option value="">Select Unit</option>
    </select>

    
<label for="editCartQuantity">Quantity</label>
<input
    id="editCartQuantity"
    oninput="editCartQuantityChanged(); editCartProductChanged()"
    type="number"
    min="1"
    step="any"
    placeholder="Quantity"
>


    <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
        <input
            id="editManualCartCost"
            type="checkbox"
            onchange="toggleEditManualCartCost()"
            style="width:auto;margin:0;"
        >
        <span>Manual Cost</span>
    </label>

    <label for="editCartCost">Cost</label>
    <input
        id="editCartCost"
        type="number"
        min="0"
        step="0.01"
        placeholder="Cost"
        disabled
    >

    <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
        <input
            id="editManualCartGST"
            type="checkbox"
            onchange="toggleEditManualCartGST()"
            style="width:auto;margin:0;"
        >
        <span>Manual GST (%)</span>
    </label>

    <label for="editCartGST">GST (%)</label>
    <input
        id="editCartGST"
        type="number"
        min="0"
        max="100"
        step="0.01"
        placeholder="GST percentage"
        disabled
    >

    <button onclick="updateCartItem()">
        Update Cart
    </button>

</div>

 
<!-- ADD CUSTOMER -->

<div
    id="addCustomerCartForm"
    class="form-box"
>

    <button
        class="modal-close"
        onclick="closeAddCustomerCart()"
    >
        ×
    </button>

    <h3>Add a Customer</h3>

    <label for="customerCartName">Name *</label>
    <input
        id="customerCartName"
        type="text"
        placeholder="Customer name"
        required
    >

    <label for="customerCartPhone">Phone Number *</label>
    <input
        id="customerCartPhone"
        type="tel"
        placeholder="Phone number"
        required
    >

    <label for="customerCartAddress">Address *</label>
    <input
        id="customerCartAddress"
        type="text"
        placeholder="Customer address"
        required
    >

    <label for="customerCartGST">GST Number (Optional)</label>
    <input
        id="customerCartGST"
        type="text"
        placeholder="GST number"
    >

    <button onclick="addCustomerCart()">
        Add Customer
    </button>

</div>



<!-- EDIT UNIT -->

<div id="editUnitModal" style="
    position:fixed;
    inset:0;
    width:100%;
    height:100%;
    background:rgba(0,0,0,0.5);
    display:none;
    align-items:center;
    justify-content:center;
    z-index:9999;
">
    <div style="
        position:relative;
        width:350px;
        max-width:calc(100vw - 30px);
        background:white;
        padding:22px;
        border-radius:12px;
        box-shadow:0 15px 40px rgba(0,0,0,.25);
        box-sizing:border-box;
    ">

        <button
            type="button"
            class="modal-close"
            onclick="closeEditUnitModal()"
        >×</button>

        <h3 style="margin:0 0 20px 0;text-align:center;">
            Edit Unit
        </h3>

        <label for="editUnitSelect">Select Unit</label>
        <select id="editUnitSelect" style="
            width:100%;
            padding:10px;
            margin-bottom:15px;
        ">
            <option value="">Select Unit</option>
        </select>

        <label for="editUnitInput">New Unit Name</label>
        <input
            id="editUnitInput"
            type="text"
            placeholder="Enter new unit name"
            style="
                width:100%;
                padding:10px;
                margin-bottom:15px;
            "
        >

        <button
            type="button"
            class="add-button"
            style="width:100%;"
            onclick="editUnitType()"
        >
            Save Changes
        </button>

    </div>
</div>



 
<script> 
 

 
let buyAllTime=false; 
let salesAllTime=false; 
let currentSection="products"; 
 
 
function showMessage(text,success=false){ 
 
const o=document.getElementById("messageOverlay"); 
const p=document.getElementById("messagePopup"); 
 
if(o)o.remove(); 
if(p)p.remove(); 
 
const overlay=document.createElement("div"); 
 
overlay.id="messageOverlay"; 
overlay.className="popup-overlay"; 
 
const popup=document.createElement("div"); 
 
popup.id="messagePopup"; 
popup.className="popup-message"; 
 
const t=document.createElement("p"); 
 
t.textContent=text; 
t.style.color=success?"#15803d":"#dc2626"; 
 
const b=document.createElement("button"); 
 
b.textContent="OK"; 
 
b.onclick=()=>{ 
 
overlay.remove(); 
popup.remove() 
 
}; 
 
popup.append(t,b); 
 
document.body.append(overlay,popup); 
 
b.focus() 
 
} 
 
 




const modalOutsideHandlers = {};

function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;

    modal.style.display = "block";
    document.body.classList.add("modal-open");

    if (modalOutsideHandlers[id]) {
        document.removeEventListener(
            "mousedown",
            modalOutsideHandlers[id],
            true
        );
    }

    modalOutsideHandlers[id] = function (e) {
        // Ignore clicks inside the modal box
        if (modal.contains(e.target)) {
            return;
        }

        // Ignore clicks on message popups
        // Ignore mouse clicks on verification and message popups
if (
    e.target.closest &&
    e.target.closest(".popup-message, .popup-overlay")
) {
    return;
}

        // Close only when clicking outside the box
        if (modal.style.display === "block") {
            const closeFunctions = {
    addProductForm: closeAddProduct,
    editProductForm: cancelEditProduct,
    productCostForm: closeProductCost,
    addCartForm: closeAddCart,
    editCartForm: cancelEditCart,
    addCustomerCartForm: closeAddCustomerCart,
    addSaleForm: closeAddSale,
    editSaleForm: cancelEditSale,
    addBuyForm: closeAddBuy,
    editBuyForm: cancelEditBuy
};

            if (typeof closeFunctions[id] === "function") {
                closeFunctions[id]();
            } else {
                closeModal(id);
            }
        }
    };

    document.addEventListener(
        "mousedown",
        modalOutsideHandlers[id],
        true
    );
}




function closeModal(id){
    const modal = document.getElementById(id);
    if(!modal) return;

    modal.style.display = "none";

    if(modalOutsideHandlers[id]){
        document.removeEventListener(
            "mousedown",
            modalOutsideHandlers[id]
        );
        delete modalOutsideHandlers[id];
    }

    const open = document.querySelector(
        ".form-box[style*='display: block'], " +
        ".edit-form[style*='display: block']"
    );

    if(!open){
        document.body.classList.remove("modal-open");
    }
}

document.addEventListener("mousedown", function(e) {
    if (!document.body.classList.contains("modal-open")) return;

    // Never close an edit card when clicking a popup or its background
    if (
        e.target.closest &&
        e.target.closest(".popup-message, .popup-overlay")
    ) {
        return;
    }
    if (e.target === document.body ||
        e.target === document.documentElement) {
        return;
    }

    const openModalBox = document.querySelector(
        ".form-box[style*='display: block'], .edit-form[style*='display: block']"
    );

    if (!openModalBox) return;

    const rect = openModalBox.getBoundingClientRect();

    const insideBox =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

    if (!insideBox) {
        e.stopImmediatePropagation();
        closeModal(openModalBox.id);
    }
}, true);


 

 
function showSection(section){ 
 
currentSection=section; 
 
document.querySelectorAll(".section").forEach(x=>{ 
 
x.classList.remove("active") 
 
}); 
 
const selected= 
document.getElementById( 
section+"Section" 
); 
 
if(selected){ 
 
selected.classList.add("active"); 
 
} 
 
document.querySelectorAll("nav button").forEach(x=>{ 
 
x.classList.remove("active") 
 
}); 
 
const map={

products:"navProducts",
buy:"navBuy",
totalBuy:"navTotalBuy",
convert:"navConvert",
sales:"navSales",
totalSold:"navTotalSold",
profitMargin:"navProfitMargin",
cart:"navCart",
estimatedBill:"navEstimatedBill"

};
 
const active= 
document.getElementById( 
map[section] 
); 
 
if(active){ 
 
active.classList.add("active"); 
 
} 
 
refreshCurrentSection() 
 
} 

 
 
function openCart() {
    cartViewMode = "customers";
    showSection("cart");
    showCustomerSelection();
}
 
 
async function refreshCurrentSection(){ 
 
if(currentSection==="products"){ 
 
await loadProducts() 
 
} 
 
if(currentSection==="buy"){ 
 
await loadBuyProducts(); 
await loadBuys() 
 
} 
 
if(currentSection==="totalBuy"){ 
 
await loadTotalBuy() 
 
} 

if(currentSection==="convert"){

await loadConversions();

}
 
if(currentSection==="sales"){ 
 
await loadSaleProducts(); 
await loadSales() 
 
} 
 
if(currentSection==="totalSold"){ 
 
await loadTotalSold() 
 
} 
 
if(currentSection==="profitMargin"){ 
 
await loadProfitMargin() 
 
} 
 
if (currentSection === "cart" && cartViewMode === "cart") {
    await loadCart();
}
    if (currentSection === "estimatedBill") {
    await loadEstimatedBillPage();
}


 
} 
 
 
function filterInvoicesByNumber() {
    const searchInput = document.getElementById("invoiceNumberSearch");
    const tableBody = document.getElementById("estimatedBillsBody");

    if (!searchInput || !tableBody) return;

    const searchValue = searchInput.value.trim().toLowerCase();

    tableBody.querySelectorAll("tr").forEach(function (row) {
        // Invoice No is column 2 (index 1).
        const invoiceCell = row.cells[1];

        if (!invoiceCell) return;

        const invoiceNumber = invoiceCell.textContent
            .trim()
            .toLowerCase();

        row.style.display =
            invoiceNumber.includes(searchValue) ? "" : "none";
    });
}


function getTodayDate(){
 
const d=new Date(); 
 
return d.getFullYear()+ 
"-"+ 
String(d.getMonth()+1).padStart(2,"0")+ 
"-"+ 
String(d.getDate()).padStart(2,"0") 
 
} 
 
 
function initializeDateFilters(){ 
 
const today=getTodayDate(); 
 
document.getElementById( 
"buyFromDate" 
).value=today; 
 
document.getElementById( 
"buyToDate" 
).value=today; 
 
document.getElementById( 
"filterFromDate" 
).value=today; 
 
document.getElementById( 
"filterToDate" 
).value=today 
 
} 
 
 
/* ========================================================= 
   PRODUCT-SPECIFIC UNIT CONNECTION 
========================================================= */ 
 
function setupProductUnitDropdowns(){ 
 
const mappings=[ 
 
["buyProduct","buyUnit"], 
["editBuyProduct","editBuyUnit"], 
["saleProduct","saleUnit"], 
["editSaleProduct","editSaleUnit"], 
["cartProduct","cartUnit"], 
["editCartProduct","editCartUnit"] 
 
]; 
 
mappings.forEach( 
([productId,unitId])=>{ 
 
const product= 
document.getElementById(productId); 
 
const unit= 
document.getElementById(unitId); 
 
if(!product||!unit)return; 
 
product.addEventListener( 
"change", 
async function(){ 
 
 
 
 
/* 
   Sales cost must be calculated 
   after the units have finished loading. 
*/ 
 
if( 
productId==="saleProduct" && 
typeof saleProductChanged=== 
"function" 
){ 
 
await saleProductChanged(); 
 
} 
 
if( 
productId==="editSaleProduct" && 
typeof editSaleProductChanged=== 
"function" 
){ 
 
await editSaleProductChanged(); 
 
} 
 
}); 
 
}); 
 
} 
 
 
/* ========================================================= 
   SALES UNIT COST CONNECTION 
========================================================= */ 
 
function setupSalesUnitCostFlow(){ 
 
const saleUnit= 
document.getElementById( 
"saleUnit" 
); 
 
if(saleUnit){ 
 
saleUnit.addEventListener( 
"change", 
function(){ 
 
if( 
typeof saleProductChanged=== 
"function" 
){ 
 
saleProductChanged(); 
 
} 
 
}); 
 
} 
 
 
const editSaleUnit= 
document.getElementById( 
"editSaleUnit" 
); 
 
if(editSaleUnit){ 
 
editSaleUnit.addEventListener( 
"change", 
function(){ 
 
if( 
typeof editSaleProductChanged=== 
"function" 
){ 
 
editSaleProductChanged(); 
 
} 
 
}); 
 
} 
 
} 
 
 
/* =========================================================
   KEYBOARD CONTROLS
========================================================= */

document.addEventListener("keydown", e => {

    /* ESCAPE = CLOSE MODALS */
    if(e.key === "Escape"){

        document.querySelectorAll(
            ".form-box,.edit-form"
        ).forEach(x => {

            x.style.display = "none";

        });

        document.body.classList.remove(
            "modal-open"
        );

        return;
    }


    /* ENTER CONTROLS */
    if(e.key !== "Enter"){
        return;
    }


    const target = e.target;



/* PASSWORD POPUP HAS ITS OWN KEYBOARD HANDLING */
if(
    target.closest(".popup-message") &&
    target.classList.contains("password-input")
){
    return;
}


    /* PRODUCT SEARCH */
    if(target.id === "productSearch"){

        e.preventDefault();

        searchProducts();

        return;
    }


    /* DO NOT HANDLE ENTER ON BUTTONS */
    if(target.tagName === "BUTTON"){
        return;
    }


    /* PRODUCT COST IS HANDLED BY products.js */
    if(target.id === "productUnitCost"){
        return;
    }


    /* FIND VISIBLE FORM */
    const visible = 
    document.querySelector( 
        ".form-box[style*='display: block'],.edit-form[style*='display: block'],.edit-form[style*='display: flex']" 
    );


    if(!visible){
        return;
    }


    e.preventDefault();


    /* ADD PRODUCT */
    if(visible.id === "addProductForm"){

        addProduct();

        return;
    }


    /* EDIT PRODUCT */
    if(visible.id === "editProductForm"){

        updateProduct();

        return;
    }


    /* ADD BUY */
    if(visible.id === "addBuyForm"){

        addBuy();

        return;
    }


    /* EDIT BUY */
    if(visible.id === "editBuyForm"){

        updateBuy();

        return;
    }


    /* ADD SALE */
    if(visible.id === "addSaleForm"){

        addSale();

        return;
    }


    /* EDIT SALE */
    if(visible.id === "editSaleForm"){

        updateSale();

        return;
    }


    /* ADD CUSTOMER */
if (visible.id === "addCustomerCartForm") {
    addCustomerCart();
    return;
}

/* ADD CART */
if (visible.id === "addCartForm") {
    addCartItem();
    return;
}

/* EDIT UNIT */

/* EDIT UNIT */
if(visible.id === "editUnitModal"){
    editUnitType();
    return;
}

/* GLOBAL UNIT DELETE - ENTER KEY */
if(visible.id === "deleteUnitModal"){
    deleteSelectedUnit();
    return;
}

    /* EDIT CART */
    if(visible.id === "editCartForm"){

        updateCartItem();

        return;
    }

});


initializeDateFilters();
 
</script> 
 
 
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>

<script>
${req.splitScripts||""}
</script>


 
 
<script> 
 
/* 
   Modules are loaded above this point. 
*/ 
 
setupProductUnitDropdowns(); 
 
setupSalesUnitCostFlow(); 

window.addEventListener("load", async function(){

    const unitDropdowns = [
        "buyUnit",
        "editBuyUnit",
        "saleUnit",
        "editSaleUnit",
        "cartUnit",
        "editCartUnit"
    ];

    for(const selectId of unitDropdowns){

        if(typeof loadProductUnits === "function"){

            await loadProductUnits("", selectId);

        }

    }

});
 
</script> 
 
 
<script> 
 
try{ 
 
const storedUser= 
localStorage.getItem("user"); 
 
if(storedUser){ 
 
const user= 
JSON.parse(storedUser); 
 
const name= 
user.user_metadata && 
user.user_metadata.full_name 
? 
user.user_metadata.full_name 
: 
user.email; 
 
document.getElementById( 
"userName" 
).textContent=name 
 
} 
 
}catch(e){ 
 
console.error( 
"USER ERROR:", 
e 
) 
 
} 
 
 
refreshCurrentSection(); 
 
 
setInterval(()=>{ 
 
refreshCurrentSection() 
 
},1000); 
 
 
setInterval(()=>{ 
 
checkAccountSession() 
 
},1000); 
 
</script> 
 
</body> 
</html>`); 
 
};


