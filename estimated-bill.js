
let estimatedBillCurrentPreview = null;
let estimatedBillLoading = false;
let estimatedBillPageLoaded = false;

async function estimatedBillApi(action, data = {}) {
    return await cartApi(action, data);
}

function estimatedBillEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (ch) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[ch];
    });
}

function estimatedBillMoney(value) {
    return Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function estimatedBillToday() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
}

async function loadEstimatedBillPage(force = false) {
    if (
        estimatedBillLoading ||
        (estimatedBillPageLoaded && !force)
    ) {
        return;
    }
    estimatedBillLoading = true;

    try {
        const customerSelect = document.getElementById(
            "estimatedBillCustomer"
        );

        if (!customerSelect) return;

        const previousPhone = customerSelect.value;

        const customers = await estimatedBillApi(
            "loadCustomerCarts"
        );

        customerSelect.innerHTML =
            '<option value="">Select Customer</option>';

        if (!Array.isArray(customers)) {
            throw new Error("Could not load customers.");
        }

        customers.forEach(function (customer) {
            const option = document.createElement("option");

            option.value = String(customer.phone || "");

            option.textContent =
                String(customer.person_name || "Unnamed Customer") +
                " (" + String(customer.phone || "") + ")";

            option.dataset.customer = JSON.stringify(customer);

            customerSelect.appendChild(option);
        });

        if (
            previousPhone &&
            Array.from(customerSelect.options).some(
                option => option.value === previousPhone
            )
        ) {
            customerSelect.value = previousPhone;
        }

await loadEstimatedBills();
estimatedBillPageLoaded = true;
    } catch (error) {
        console.error("ESTIMATED BILL PAGE ERROR:", error);

        showMessage(
            error.message || "Could not load the Estimated Bill page."
        );
    } finally {
        estimatedBillLoading = false;
    }
}

async function previewEstimatedBill() {
    try {
        const customerSelect = document.getElementById(
            "estimatedBillCustomer"
        );

        const phone = String(customerSelect.value || "").trim();

        if (!phone) {
            showMessage("Please select a customer.");
            return;
        }

        const selectedOption =
            customerSelect.options[customerSelect.selectedIndex];

        const customer = JSON.parse(
            selectedOption.dataset.customer || "{}"
        );

        const cartRows = await estimatedBillApi("loadCart", {
            phone_number: phone
        });

        if (!Array.isArray(cartRows) || cartRows.length === 0) {
            showMessage(
                "This customer's cart is empty. Add items before creating an estimated bill."
            );
            return;
        }

        const items = cartRows.map(function (row) {
            const quantity = Number(row.quantity);
            const price = Number(row.cost);

            if (
                !Number.isFinite(quantity) ||
                quantity <= 0 ||
                !Number.isFinite(price) ||
                price < 0
            ) {
                throw new Error(
                    "A cart item has an invalid quantity or price. Please correct the cart first."
                );
            }

            return {
                product_name: String(row.product_name || ""),
                unit: String(row.unit || ""),
                quantity: quantity,
                price: price,
                amount: Math.round(price * quantity * 100) / 100
            };
        });

        const totalQuantity = {};

        items.forEach(function (item) {
            const unit = item.unit || "Unspecified";

            totalQuantity[unit] =
                (totalQuantity[unit] || 0) + item.quantity;
        });

        const totalAmount = Math.round(
            items.reduce((sum, item) => sum + item.amount, 0) * 100
        ) / 100;

        estimatedBillCurrentPreview = {
            bill_no: null,
            bill_date: estimatedBillToday(),
            customer_phone: phone,
            customer_name: String(customer.person_name || ""),
            customer_address: String(customer.address || ""),
            customer_gstin: String(customer.gstin || ""),
            items: items,
            total_quantity: totalQuantity,
            total_amount: totalAmount
        };

        renderEstimatedBillPreview(estimatedBillCurrentPreview);
    } catch (error) {
        console.error("ESTIMATED BILL PREVIEW ERROR:", error);

        showMessage(
            error.message || "Could not preview the estimated bill."
        );
    }
}


/* =========================================
   INVOICE PREVIEW
   Anushka Enterprises
========================================= */

let invoiceCurrentPreview = null;



async function viewSavedInvoiceForBill(billNo) {
    const number = Number(billNo);

    if (!Number.isSafeInteger(number) || number <= 0) {
        alert("Invalid estimated bill number.");
        return;
    }

    try {
        const result = await cartApi("getSavedInvoiceForBill", {
            bill_no: number
        });

        const invoice = Array.isArray(result)
            ? result[0]
            : result;

        if (!invoice || !invoice.invoice_number) {
            alert("No saved invoice was found for this estimated bill.");
            return;
        }

        const savedInvoice = {
                _saved: true,

            invoice_no: invoice.invoice_number,
            invoice_date: invoice.invoice_date,
            customer_name: invoice.customer_name,
            customer_phone: invoice.customer_phone,
            customer_address: invoice.customer_address,
            customer_gstin: invoice.customer_gstin,

            seller_name: invoice.seller_name,
            seller_address: invoice.seller_address,
            seller_phone: invoice.seller_phone,
            seller_gstin: invoice.seller_gstin,

            items: invoice.items,
            total_cgst: Number(invoice.total_cgst || 0),
            total_sgst: Number(invoice.total_sgst || 0),
            total_gst: Number(invoice.total_gst || 0),
            grand_total: Number(invoice.total_amount || 0)
        };

        invoiceCurrentPreview = savedInvoice;
        renderInvoicePreview(savedInvoice);

    } catch (error) {
        let details = {};

        try {
            details = JSON.parse(error.message || "{}");
        } catch (_) {}

        const message = details.error || "";

        if (message.includes("No saved invoice matching")) {
            alert(
                "No saved invoice matches this estimated bill yet. " +
                "Save an invoice first, then try again."
            );
            return;
        }

        if (message.includes("More than one saved invoice matches")) {
            alert(
                "Multiple saved invoices match this bill. " +
                "The correct invoice cannot be identified safely."
            );
            return;
        }

        if (message.includes("estimated bill was not found")) {
            alert("This saved estimated bill could not be found.");
            return;
        }

        console.error("OPEN SAVED INVOICE ERROR:", error);
        alert(message || "Could not open the saved invoice.");
    }
}



/* =========================================
   HELPERS
========================================= */

function invoiceGetValue(obj, keys) {
    for (const key of keys) {
        if (
            obj &&
            obj[key] !== undefined &&
            obj[key] !== null &&
            String(obj[key]).trim() !== ""
        ) {
            return obj[key];
        }
    }

    return "";
}

function invoiceNumber() {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());

    const get = type =>
        parts.find(part => part.type === type)?.value || "";

    return "AE" +
        get("day") +
        get("month") +
        get("year") +
        get("hour") +
        get("minute") +
        get("second");
}

function invoiceDate() {
    return new Date().toISOString();
}

function invoiceNumberValue(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

function invoiceMoney(value) {
    return invoiceNumberValue(value).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


/* =========================================
   INVOICE BUTTON
========================================= */


async function previewInvoice() {
    try {
        const customerSelect = document.getElementById(
            "estimatedBillCustomer"
        );

        if (!customerSelect || !customerSelect.value) {
            throw new Error("Please select a customer.");
        }

        const selectedOption =
            customerSelect.options[customerSelect.selectedIndex];

        const customer = JSON.parse(
            selectedOption.dataset.customer || "{}"
        );

        const phone = String(customerSelect.value).trim();

        // GSTIN is optional. Other customer details are required.
        const customerName = String(invoiceGetValue(customer, [
            "person_name", "name", "customer_name"
        ])).trim();

        const customerAddress = String(invoiceGetValue(customer, [
            "address", "customer_address"
        ])).trim();

        const customerPhone = String(invoiceGetValue(customer, [
            "phone", "phone_number"
        ]) || phone).trim();

        if (!customerName) {
            throw new Error("Customer name is missing.");
        }

        if (!customerAddress) {
            throw new Error("Customer address is missing.");
        }

        if (!customerPhone) {
            throw new Error("Customer phone number is missing.");
        }

        // Seller details must be filled in below before generating.
        const seller = {
            name: "ANUSHKA ENTERPRISES",
            address: "Andhra Pradesh, Vijayawada, Krishna lanka", // Enter your business address
            phone: "9949766988",   // Enter your business phone number
            gstin: ""    // Optional
        };

        if (!seller.name.trim()) {
            throw new Error("Seller name is missing.");
        }

        if (!seller.address.trim()) {
            throw new Error("Seller address is missing. Add it in previewInvoice().");
        }

        if (!seller.phone.trim()) {
            throw new Error("Seller phone number is missing. Add it in previewInvoice().");
        }

        // Load the customer's current cart.
        const cartRows = await estimatedBillApi("loadCart", {
            phone_number: phone
        });

        if (!Array.isArray(cartRows) || cartRows.length === 0) {
            throw new Error("This customer's cart is empty.");
        }

        // Fetch product records from your backend, which should
        // retrieve them from Supabase.
                // Fetch invoice details by product name AND unit.
        async function getInvoiceProductDetails(row) {
            const name = String(row.product_name || "").trim();
            const unit = String(row.unit || "").trim();

            if (!name) {
                throw new Error(
                    "A cart item is missing its product name."
                );
            }

            if (!unit) {
                throw new Error(`Unit is missing for "${name}".`);
            }

            const response = await fetch("/api/sales", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    action: "getUnitInvoiceDetails",
                    product_name: name,
                    unit: unit
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error ||
                    `Could not fetch invoice details for "${name}" (${unit}).`
                );
            }

            if (!Array.isArray(result) || result.length !== 1) {
                throw new Error(
                    `Expected exactly one product-unit record for "${name}" (${unit}), but found ${
                        Array.isArray(result) ? result.length : 0
                    }.`
                );
            }

            return result[0];
        }
        let totalCGST = 0;
        let totalSGST = 0;
        let totalGST = 0;
        let grandTotal = 0;

        // Validate every cart item before rendering anything.
                // Validate every cart item before rendering anything.
        const items = await Promise.all(cartRows.map(async function (row) {
            const product = await getInvoiceProductDetails(row);

            const name = String(invoiceGetValue(row, [
                "product_name", "name", "item_name"
            ])).trim();

            const quantity = Number(row.quantity);

            const unit = String(invoiceGetValue(row, [
                "unit", "product_unit"
            ])).trim();

            const priceValue = invoiceGetValue(row, [
                "selling_price", "sellingPrice", "cost"
            ]);

            const sellingPrice = Number(priceValue);

            // MRP comes from the Supabase product record.
                        // Values fetched from Supabase product_units.
            const mrpValue = product.mrp;
            const csRateValue = product.cost;
            const gstValue = product.gst_percent;
            if (!name) {
                throw new Error("Product name is missing.");
            }

            if (!Number.isFinite(quantity) || quantity <= 0) {
                throw new Error(`Invalid quantity for "${name}".`);
            }

            if (!unit) {
                throw new Error(`Unit is missing for "${name}".`);
            }

            if (
                priceValue === "" ||
                !Number.isFinite(sellingPrice) ||
                sellingPrice <= 0
            ) {
                throw new Error(
                    `Selling price is missing or invalid for "${name}".`
                );
            }

            if (
                mrpValue === "" ||
                !Number.isFinite(Number(mrpValue)) ||
                Number(mrpValue) <= 0
            ) {
                throw new Error(`MRP is missing for "${name}".`);
            }

            if (
                csRateValue === "" ||
                !Number.isFinite(Number(csRateValue)) ||
                Number(csRateValue) < 0
            ) {
                throw new Error(`CS Rate is missing for "${name}".`);
            }

            if (
                gstValue === "" ||
                !Number.isFinite(Number(gstValue)) ||
                Number(gstValue) < 0
            ) {
                throw new Error(`GST% is missing for "${name}".`);
            }

            const gstPercent = Number(gstValue);

            const netAmount = Math.round(
                quantity * sellingPrice * 100
            ) / 100;

            // Selling price is GST-inclusive.
            const gstAmount = Math.round(
                netAmount * gstPercent / (100 + gstPercent) * 100
            ) / 100;

            const cgst = Math.round(gstAmount / 2 * 100) / 100;
            const sgst = Math.round((gstAmount - cgst) * 100) / 100;

            totalCGST += cgst;
            totalSGST += sgst;
            totalGST += gstAmount;
            grandTotal += netAmount;

                        return {
                name,
                quantity,
                unit,
                mrp: Number(mrpValue),
                cs_rate: Number(csRateValue),
                gst_percent: gstPercent,
                cgst,
                sgst,
                gst_amount: gstAmount,
                net_amount: netAmount
            };
        }));

        invoiceCurrentPreview = {
            invoice_no: invoiceNumber(),
            invoice_date: invoiceDate(),

            customer_name: customerName,
            customer_address: customerAddress,
            customer_phone: customerPhone,
            customer_gstin: String(invoiceGetValue(customer, [
                "gstin", "gst_in", "GSTIN"
            ])).trim(),

            seller_name: seller.name,
            seller_address: seller.address,
            seller_phone: seller.phone,
            seller_gstin: seller.gstin,

            items,
            total_cgst: Math.round(totalCGST * 100) / 100,
            total_sgst: Math.round(totalSGST * 100) / 100,
            total_gst: Math.round(totalGST * 100) / 100,
            grand_total: Math.round(grandTotal * 100) / 100
        };

        renderInvoicePreview(invoiceCurrentPreview);

    } catch (error) {
        console.error("INVOICE PREVIEW ERROR:", error);

        showMessage(
            error.message || "Could not generate the invoice."
        );
    }
}



/* =========================================
   RENDER INVOICE
========================================= */

function renderInvoicePreview(invoice) {
    const preview = document.getElementById(
        "estimatedBillPreview"
    );

    if (!preview || !invoice) return;

    const sellerDetails = [
    invoice.seller_address,
    invoice.seller_phone
        ? "Phone: " + invoice.seller_phone : "",
    "GSTIN: " + String(invoice.seller_gstin || "").trim()
].filter(Boolean);

const customerDetails = [
    invoice.customer_address,
    invoice.customer_phone
        ? "Phone: " + invoice.customer_phone : "",
    "GSTIN: " + String(invoice.customer_gstin || "").trim()
].filter(Boolean);

    const rows = invoice.items.map(function (item) {
        return `
            <tr>
                <td>${estimatedBillEscape(item.name)}</td>
                <td>${estimatedBillEscape(item.quantity)}</td>
                <td>${estimatedBillEscape(item.unit)}</td>
                <td>${item.mrp === "" ? "" :
                    "₹" + invoiceMoney(item.mrp)}</td>
                <td>${item.cs_rate === "" ? "" :
                    "₹" + invoiceMoney(item.cs_rate)}</td>
                <td>${item.gst_percent === "" ? "" :
                    estimatedBillEscape(item.gst_percent) + "%"}</td>
                <td>₹${invoiceMoney(
    Number(item.cgst || 0) + Number(item.sgst || 0)
)}</td>
                <td>₹${invoiceMoney(item.net_amount)}</td>
            </tr>
        `;
    }).join("");

    preview.innerHTML = `
        <div class="invoice-paper">

            <style>
                .invoice-paper {
                    background: #fff;
                    color: #111;
                    padding: 24px;
                    font-family: Arial, sans-serif;
                    font-size: 12px;
                }

                .invoice-paper * {
                    box-sizing: border-box;
                }

                .invoice-paper .invoice-heading {
                    text-align: center;
                    border-bottom: 2px solid #222;
                    padding-bottom: 14px;
                    margin-bottom: 18px;
                }

                .invoice-paper .invoice-heading h2 {
                    margin: 0 0 10px;
                    font-size: 23px;
                }

                .invoice-paper .invoice-heading h3 {
                    margin: 0 0 8px;
                    font-size: 18px;
                }

                .invoice-paper .invoice-parties {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    margin-bottom: 20px;
                }

                .invoice-paper .invoice-party {
                    padding: 12px;
                    border: 1px solid #555;
                    overflow-wrap: anywhere;
                    min-height: 110px;
                }

                .invoice-paper .invoice-party + .invoice-party {
                    border-left: 0;
                }

                .invoice-paper .invoice-party h4 {
                    margin: 0 0 10px;
                    font-size: 13px;
                }

                .invoice-paper .invoice-party p {
                    margin: 5px 0;
                }

                .invoice-paper .invoice-meta {
                    display: flex;
                    justify-content: space-between;
                    gap: 10px;
                    margin-bottom: 12px;
                }

                .invoice-paper .invoice-table-wrap {
                    width: 100%;
                    overflow-x: auto;
                }

                .invoice-paper .invoice-items {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 10px;
                }

                .invoice-paper .invoice-items th,
                .invoice-paper .invoice-items td {
                    border: 1px solid #555;
                    padding: 7px 4px;
                    text-align: left;
                    overflow-wrap: anywhere;
                }

                .invoice-paper .invoice-items th {
                    background: #eef1f5;
                }

                .invoice-paper .invoice-summary {
                    width: 280px;
                    max-width: 100%;
                    margin: 18px 0 0 auto;
                    border: 1px solid #555;
                    padding: 12px;
                }

                .invoice-paper .invoice-summary p {
                    display: flex;
                    justify-content: space-between;
                    gap: 15px;
                    margin: 8px 0;
                }

                .invoice-paper .invoice-summary .invoice-grand {
                    border-top: 1px solid #555;
                    padding-top: 10px;
                    font-size: 15px;
                    font-weight: bold;
                }

                .invoice-paper .invoice-signatures {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 24px;
                    margin-top: 55px;
                }

                .invoice-paper .invoice-signature {
                    border-top: 1px solid #555;
                    text-align: center;
                    padding-top: 8px;
                }

                .invoice-paper .invoice-actions {
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                    margin-top: 22px;
                }

                @media (max-width: 600px) {
                    .invoice-paper {
                        padding: 10px;
                    }

                    .invoice-paper .invoice-items {
                        min-width: 850px;
                    }

                    .invoice-paper .invoice-meta {
                        flex-direction: column;
                    }
                }

                @media print {
                    body * {
                        visibility: hidden;
                    }

                    #estimatedBillPreviewModal,
                    #estimatedBillPreviewModal * {
                        visibility: visible;
                    }

                    #estimatedBillPreviewModal {
                        position: absolute !important;
                        inset: 0 !important;
                        display: block !important;
                        background: white !important;
                        padding: 0 !important;
                        overflow: visible !important;
                    }

                    #estimatedBillPreviewModal > div {
                        max-width: none !important;
                        max-height: none !important;
                        overflow: visible !important;
                        box-shadow: none !important;
                        border-radius: 0 !important;
                        padding: 0 !important;
                    }

                    #closeEstimatedBillPreviewModal,
                    .invoice-paper .invoice-actions {
                        display: none !important;
                    }

                    .invoice-paper {
                        padding: 8mm !important;
                    }

                    .invoice-paper .invoice-items {
                        min-width: 0 !important;
                        font-size: 8px !important;
                    }

                    .invoice-paper .invoice-items th,
                    .invoice-paper .invoice-items td {
                        padding: 4px 2px !important;
                    }

                    @page {
                        size: A4 landscape;
                        margin: 8mm;
                    }
                }
            </style>

            <div class="invoice-heading">
                <h2>ANUSHKA ENTERPRISES</h2>
                <h3>INVOICE</h3>
            </div>

            <div class="invoice-meta">
                <span>
                    <strong>Invoice No:</strong>
                    ${estimatedBillEscape(invoice.invoice_no)}
                </span>
                <span>
                    <strong>Date:</strong>
                    ${estimatedBillEscape(invoice.invoice_date)}
                </span>
            </div>

            <div class="invoice-parties">
                <div class="invoice-party">
                    <h4>FROM</h4>
                    <p><strong>ANUSHKA ENTERPRISES</strong></p>
                    ${sellerDetails.map(line =>
                        `<p>${estimatedBillEscape(line)}</p>`
                    ).join("")}
                </div>

                <div class="invoice-party">
                    <h4>BILL TO</h4>
                    <p><strong>${estimatedBillEscape(invoice.customer_name)}</strong></p>
                    ${customerDetails.map(line =>
                        `<p>${estimatedBillEscape(line)}</p>`
                    ).join("")}
                </div>
            </div>

            <div class="invoice-table-wrap">
                <table class="invoice-items">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Quantity</th>
                            <th>Unit</th>
                            <th>MRP</th>
                            <th>CS Rate</th>
                            <th>GST%</th>
                            <th>GST Cost</th>
                            <th>Net Amount</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>

            <div class="invoice-summary">
                <p>
                    <span>Total CGST</span>
                    <strong>₹${invoiceMoney(invoice.total_cgst)}</strong>
                </p>
                <p>
                    <span>Total SGST</span>
                    <strong>₹${invoiceMoney(invoice.total_sgst)}</strong>
                </p>
                <p>
                    <span>Total GST</span>
                    <strong>₹${invoiceMoney(invoice.total_gst)}</strong>
                </p>
                <p class="invoice-grand">
                    <span>Grand Total</span>
                    <span>₹${invoiceMoney(invoice.grand_total)}</span>
                </p>
            </div>

            <div class="invoice-signatures">
                <div class="invoice-signature">
                    Customer Signature
                </div>
                <div class="invoice-signature">
                    For Anushka Enterprises<br><br>
                    Authorized Signature
                </div>
            </div>

<div class="invoice-actions">
    ${
        invoice._saved === true
            ? ""
            : `<button
                    type="button"
                    class="add-button"
                    id="saveInvoiceButton"
                    onclick="saveInvoicePreview()"
                >
                    Save Invoice
                </button>`
    }

    ${
        invoice._saved === true
            ? `<button
                    type="button"
                    class="add-button"
                    id="printInvoiceButton"
                    onclick="printInvoicePreview()"
                >
                    Print Invoice
                </button>`
            : ""
    }
</div>


        </div>
    `;

    // Reuse the existing preview modal without changing
    // the Estimated Bill rendering function.
    openEstimatedBillPreviewModal();
}


/* =========================================
   PRINT / SAVE AS PDF
========================================= */


async function saveInvoicePreview() {
    const invoice = invoiceCurrentPreview;

    if (!invoice) {
        showMessage("Please preview an invoice first.");
        return;
    }

    const button = document.getElementById("saveInvoiceButton");

    if (!button) {
        showMessage("Save Invoice button was not found.");
        return;
    }

    if (invoice._saved === true) {
        showMessage("This invoice has already been saved.");
        return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {
        const response = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "saveInvoice",
                invoice: invoice
            })
        });

        const result = await response.json();

        if (!response.ok) {
            if (
                response.status === 409 ||
                /duplicate key|unique constraint/i.test(
                    String(result.message || result.error || "")
                )
            ) {
                throw new Error(
                    "This invoice number already exists. Generate a new invoice number before saving."
                );
            }

            throw new Error(
                result.message ||
                result.error ||
                "Could not save the invoice."
            );
        }

        invoice._saved = true;

renderInvoicePreview(invoice);

showMessage("Invoice saved successfully.", "success");

    } catch (error) {
        console.error("SAVE INVOICE ERROR:", error);

        button.disabled = false;
        button.textContent = "Save Invoice";

        showMessage(
            error.message || "Could not save the invoice."
        );
    }
}

function printInvoicePreview() {
    if (!invoiceCurrentPreview) {
        showMessage("Please preview an invoice first.");
        return;
    }

    window.print();
}



function renderEstimatedBillPreview(bill) {
    const preview = document.getElementById("estimatedBillPreview");

    if (!preview || !bill) return;

    const itemRows = (bill.items || []).map(function (item) {
        return `
            <tr>
                <td>${estimatedBillEscape(item.product_name)}</td>
                <td>₹${estimatedBillMoney(item.price)}</td>
                <td>${estimatedBillEscape(item.quantity)} / ${estimatedBillEscape(item.unit)}</td>
                <td>₹${estimatedBillMoney(item.amount)}</td>
            </tr>
        `;
    }).join("");

    const quantitySummary = Object.entries(
        bill.total_quantity || {}
    ).map(function ([unit, quantity]) {
        return `
            <span class="estimated-bill-total-unit">
                ${estimatedBillEscape(unit)}:
                ${estimatedBillEscape(quantity)}
            </span>
        `;
    }).join("");

    preview.innerHTML = `
        <div class="estimated-bill-paper">

            <div class="estimated-bill-top">

                <div class="estimated-bill-company">
                    <h2>ANUSHKA ENTERPRISES</h2>
                </div>

                <div class="estimated-bill-customer">
                    <p><strong>${estimatedBillEscape(bill.customer_name)}</strong></p>
                    <p>${estimatedBillEscape(bill.customer_address)}</p>
                    <p>Phone: ${estimatedBillEscape(bill.customer_phone)}</p>
                    <p>GSTIN: ${estimatedBillEscape(bill.customer_gstin || "")}</p>
                </div>

            </div>

            <div class="estimated-bill-heading">
    <h3>ESTIMATED BILL</h3>
    <p>
        Bill No: ${bill.bill_no
            ? estimatedBillEscape(bill.bill_no)
            : "Not saved yet"}
    </p>
    <p>Date: ${estimatedBillEscape(bill.bill_date)}</p>
</div>

            
<div class="estimated-bill-table-wrapper">
    <table class="estimated-bill-items">

        <thead>
            <tr>
                <th>Product Name</th>
                <th>Price</th>
                <th>Quantity / Type of Unit</th>
                <th>Amount</th>
            </tr>
        </thead>

        <tbody>
            ${itemRows}
        </tbody>

    </table>
</div>


            <div class="estimated-bill-totals">
                <p><strong>Total Quantity</strong></p>
                <div>${quantitySummary}</div>

                <h3>
                    Total Amount: ₹${estimatedBillMoney(bill.total_amount)}
                </h3>
            </div>

            <div class="estimated-bill-actions">
    ${
        bill.bill_no
            ? ""
            : `<button class="add-button" onclick="saveEstimatedBill()">Save Estimated Bill</button>`
    }

    ${
        bill.bill_no
            ? `<button
                    class="add-button"
                    onclick="downloadEstimatedBillPDF()"
                >
                    Download PDF
                </button>`
            : ""
    }
</div>

        </div>
    `;

        preview.style.display = "none";

    openEstimatedBillPreviewModal();
}

function openEstimatedBillPreviewModal() {
    let modal = document.getElementById(
        "estimatedBillPreviewModal"
    );

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "estimatedBillPreviewModal";

        modal.style.cssText = `
            display: none;
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.55);
            z-index: 10000;
            padding: 20px;
            overflow-y: auto;
            align-items: center;
            justify-content: center;
        `;

        modal.innerHTML = `
    <div style="
        background: white;
        width: 100%;
        max-width: 900px;
        max-height: 90vh;
        overflow-x: hidden;
        overflow-y: auto;
        border-radius: 14px;
        padding: 20px;
        position: relative;
        box-shadow: 0 8px 30px rgba(0,0,0,0.25);
        box-sizing: border-box;
    ">
                <button
    type="button"
    class="modal-close"
    id="closeEstimatedBillPreviewModal"
    aria-label="Close"
>×</button>

                <div id="estimatedBillModalContent"></div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.addEventListener("click", function (event) {
            if (event.target === modal) {
                closeEstimatedBillPreviewModal();
            }
        });

        document.getElementById(
            "closeEstimatedBillPreviewModal"
        ).addEventListener("click", closeEstimatedBillPreviewModal);
    }

    const preview = document.getElementById(
        "estimatedBillPreview"
    );

    const content = document.getElementById(
        "estimatedBillModalContent"
    );

    if (!preview || !content) return;

    content.innerHTML = preview.innerHTML;

    modal.style.display = "flex";
    document.body.style.overflow = "hidden";
}

function closeEstimatedBillPreviewModal() {
    const modal = document.getElementById(
        "estimatedBillPreviewModal"
    );

    if (modal) {
        modal.style.display = "none";
    }

    document.body.style.overflow = "";
}

async function saveEstimatedBill() {
    const bill = estimatedBillCurrentPreview;

    if (!bill || bill.bill_no) {
        showMessage("Please preview a new bill first.");
        return;
    }

    const saveButton = document.querySelector(
        "#estimatedBillPreview button[onclick='saveEstimatedBill()']"
    );

    if (saveButton) {
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";
    }

    try {
        const result = await estimatedBillApi(
            "saveEstimatedBill",
            {
                phone_number: bill.customer_phone
            }
        );

        const savedBill = Array.isArray(result) ? result[0] : result;

        if (!savedBill || !savedBill.bill_no) {
            throw new Error(
                "The bill was submitted, but the saved bill details were not returned. Check Saved Estimated Bills before retrying."
            );
        }

        estimatedBillCurrentPreview = savedBill;

        renderEstimatedBillPreview(savedBill);

        await loadEstimatedBills();

        showMessage(
            "Estimated Bill saved successfully. You can download its PDF now.",
            true
        );
    } catch (error) {
        console.error("SAVE ESTIMATED BILL ERROR:", error);

        showMessage(
            error.message || "Could not save the estimated bill."
        );

        if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = "Save Estimated Bill";
        }
    }
}


async function loadEstimatedBills() {
    const body = document.getElementById("estimatedBillsBody");

    if (!body) return;

    try {
        const bills = await estimatedBillApi("loadEstimatedBills");

        if (!Array.isArray(bills) || bills.length === 0) {
            body.innerHTML = `
                <tr>
                    <td colspan="6">No saved estimated bills.</td>
                </tr>
            `;
            return;
        }

        body.innerHTML = bills.map(function (bill) {
            return `
                <tr>
                    <td>${estimatedBillEscape(bill.bill_no)}</td>
                    <td>Loading...</td>
                    <td>${estimatedBillEscape(bill.bill_date)}</td>
                    <td>${estimatedBillEscape(bill.customer_name)}</td>
                    <td>₹${estimatedBillMoney(bill.total_amount)}</td>
                    <td>
                        <div class="table-actions">
                            <button
                                type="button"
                                title="View estimated bill"
                                onclick="viewEstimatedBill(${Number(bill.bill_no)})"
                            >👁️</button>

                            <button
                                type="button"
                                title="Open saved invoice"
                                onclick="viewSavedInvoiceForBill(${Number(bill.bill_no)})"
                            >📄</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join("");

        // Load the actual invoice number for each saved bill.
          await Promise.all(bills.map(async function (bill, index) {
   const rows = body.querySelectorAll("tr");
   const row = rows[index];
   if (!row) return;

   const invoiceCell = row.cells[1];

   try {
    const result = await cartApi("getSavedInvoiceForBill", {
     bill_no: Number(bill.bill_no)
    });

    const invoice = Array.isArray(result) ? result[0] : result;

    invoiceCell.textContent =
     invoice && invoice.invoice_number
      ? invoice.invoice_number
      : "—";

   } catch (error) {
    console.error("LOAD INVOICE NUMBER ERROR:", bill.bill_no, error);
    invoiceCell.textContent = "—";
   }
  }));

  filterInvoicesByNumber();

    } catch (error) {
        console.error("LOAD ESTIMATED BILLS ERROR:", error);

        body.innerHTML = `
            <tr>
                <td colspan="6">Could not load saved bills.</td>
            </tr>
        `;
    }
}


async function viewEstimatedBill(billNo) {
    try {
        const result = await estimatedBillApi("getEstimatedBill", {
            bill_no: billNo
        });

        const bill = Array.isArray(result) ? result[0] : result;

        if (!bill || !bill.bill_no) {
            throw new Error("Saved estimated bill not found.");
        }

        estimatedBillCurrentPreview = bill;

        renderEstimatedBillPreview(bill);
    } catch (error) {
        console.error("VIEW ESTIMATED BILL ERROR:", error);

        showMessage(
            error.message || "Could not open the saved estimated bill."
        );
    }
}

function downloadEstimatedBillPDF() {
    const bill = estimatedBillCurrentPreview;

    if (!bill) {
        showMessage("Please preview or open a bill first.");
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        showMessage(
            "The PDF library could not load. Check your internet connection and try again."
        );
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ unit: "mm", format: "a4" });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        const left = 14;
        const right = pageWidth - 14;

        let y = 18;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(16);
        pdf.text("ANUSHKA ENTERPRISES", left, y);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        const customerLines = [
            String(bill.customer_name || ""),
            String(bill.customer_address || ""),
            "Phone: " + String(bill.customer_phone || "")
        ];

        customerLines.push(
    "GSTIN: " + String(bill.customer_gstin || "").trim()
);

        let customerY = 12;

        customerLines.forEach(function (line) {
            const wrapped = pdf.splitTextToSize(line, 75);

            pdf.text(wrapped, right, customerY, { align: "right" });

            customerY += wrapped.length * 5;
        });

        y = Math.max(34, customerY + 4);

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13);
        pdf.text("ESTIMATED BILL", left, y);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        y += 7;

        pdf.text(
    "Bill No: " + (bill.bill_no || "Not saved"),
    left,
    y
);

        pdf.text(
            "Date: " + String(bill.bill_date || ""),
            right,
            y,
            { align: "right" }
        );

        y += 9;

        const columns = [
            { x: 14, width: 72 },
            { x: 89, width: 26 },
            { x: 117, width: 43 },
            { x: 163, width: 33 }
        ];

        function drawTableHeader() {
            pdf.setFillColor(17, 24, 39);
            pdf.rect(left, y - 5, pageWidth - 28, 10, "F");

            pdf.setTextColor(255, 255, 255);
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(8.5);

            pdf.text("Product Name", columns[0].x + 1, y + 1);
            pdf.text("Price", columns[1].x + 1, y + 1);
            pdf.text("Quantity / Type of Unit", columns[2].x + 1, y + 1);
            pdf.text("Amount", columns[3].x + columns[3].width - 1, y + 1, {
                align: "right"
            });

            pdf.setTextColor(0, 0, 0);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);

            y += 10;
        }

        drawTableHeader();

        (bill.items || []).forEach(function (item) {
            const productLines = pdf.splitTextToSize(
                String(item.product_name || ""),
                columns[0].width - 3
            );

            const unitText =
                String(item.quantity) + " / " + String(item.unit || "");

            const quantityLines = pdf.splitTextToSize(
                unitText,
                columns[2].width - 2
            );

            const lineCount = Math.max(
                productLines.length,
                quantityLines.length,
                1
            );

            const rowHeight = Math.max(8, lineCount * 4.5 + 3);

            if (y + rowHeight > pageHeight - 30) {
                pdf.addPage();
                y = 18;
                drawTableHeader();
            }

            pdf.setDrawColor(210, 210, 210);
            pdf.line(left, y + rowHeight - 2, right, y + rowHeight - 2);

            pdf.text(productLines, columns[0].x + 1, y + 3);
            pdf.text(
                "Rs. " + estimatedBillMoney(item.price),
                columns[1].x + 1,
                y + 3
            );
            pdf.text(quantityLines, columns[2].x + 1, y + 3);
            pdf.text(
                "Rs. " + estimatedBillMoney(item.amount),
                columns[3].x + columns[3].width - 1,
                y + 3,
                { align: "right" }
            );

            y += rowHeight;
        });

        const quantitySummary = Object.entries(
            bill.total_quantity || {}
        ).map(function ([unit, quantity]) {
            return unit + ": " + quantity;
        });

        if (y + 35 > pageHeight - 12) {
            pdf.addPage();
            y = 18;
        }

        y += 7;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.text("Total Quantity", left, y);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);

        y += 6;

        quantitySummary.forEach(function (line) {
            if (y > pageHeight - 15) {
                pdf.addPage();
                y = 18;
            }

            pdf.text(line, left, y);
            y += 5;
        });

        if (y + 12 > pageHeight - 10) {
            pdf.addPage();
            y = 18;
        }

        y += 5;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);

        pdf.text(
            "Total Amount: Rs. " + estimatedBillMoney(bill.total_amount),
            right,
            y,
            { align: "right" }
        );

        const fileBillNo = bill.bill_no
            ? String(bill.bill_no)
            : "preview";

        pdf.save("Estimated-Bill-" + fileBillNo + ".pdf");
    } catch (error) {
        console.error("ESTIMATED BILL PDF ERROR:", error);

        showMessage(
            "Could not generate the PDF. Please try again."
        );
    }
}
