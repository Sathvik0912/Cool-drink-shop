

async function checkAccountSession(){
const token=localStorage.getItem("access_token");
if(!token){
logout();
return
}
try{
const r=await fetch("/api/session",{

headers:{

"Authorization":"Bearer "+token

}

});
if(!r.ok){
logout()
}
}catch(e){
console.error("SESSION CHECK ERROR:",e)
}
}

async function getCurrentUserEmail(){
try{
const u=JSON.parse(localStorage.getItem("user"));
return u&&u.email?u.email:null
}catch(e){
console.error("USER PARSE ERROR:",e);
return null
}
}


async function logAccountAction(
    actionType,
    recordNo,
    status,
    actionDetails = {}
) {
    try {
        const email = await getCurrentUserEmail();

        const isUnitEdit =
            ["unit_edit", "edit_unit"].includes(
                String(actionType).toLowerCase()
            );

        const isProductEdit =
            ["product_edit", "product-edit"].includes(
                String(actionType).toLowerCase()
            );


        const isSaleAction =
    ["sale_edit", "sale_delete"].includes(
        String(actionType).toLowerCase()
    );

const isBuyEdit =
    ["buy_edit", "buy_delete"].includes(
        String(actionType).toLowerCase()
    );

const isCostAction = isSaleAction || isBuyEdit;

        const data = {
            user_email: email,
            action_type: actionType,

            record_no: (isUnitEdit || isProductEdit)
                ? "N/A"
                : recordNo,
product_name: actionDetails.product_name || "N/A",

            status: status,
            attempted_at: new Date().toISOString(),

            from_quantity: isUnitEdit
                ? "N/A"
                : Number(actionDetails.from_quantity ?? 0),

            to_quantity: isUnitEdit
                ? "N/A"
                : Number(actionDetails.to_quantity ?? 0),

            from_unit: actionDetails.from_unit || "N/A",
            to_unit: actionDetails.to_unit || "N/A",

            from_cost: isCostAction
    ? Number(actionDetails.from_cost ?? 0)
    : 0,

to_cost: isCostAction
    ? Number(actionDetails.to_cost ?? 0)
    : 0
        };
        

        console.log("ACCOUNT ACTION DATA:", data);

        const r = await fetch("/api/account-action", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await r.text();

        console.log(
            "ACCOUNT ACTION RESPONSE:",
            r.status,
            result
        );

        if (!r.ok) {
            console.error("ACCOUNT ACTION LOG ERROR:", result);
            return false;
        }

        return true;

    } catch (e) {
        console.error("ACCOUNT ACTION LOG ERROR:", e);
        return false;
    }
}

async function verifyAccountPassword(
    actionType,
    recordNo,
    actionWord,
    actionDetails = {}
){return new Promise(resolve=>{
const overlay=document.createElement("div");
overlay.className="popup-overlay";
overlay.style.zIndex="99999";
const popup=document.createElement("div");
popup.className="popup-message";
popup.style.zIndex="100000";
const title=document.createElement("h3");
title.textContent="Password Required";
title.style.marginTop="0";
const msg=document.createElement("p");
msg.textContent=
actionType==="product_delete"
?"Enter your account password to delete this product."
:actionType==="product_edit"
?"Enter your account password to edit this product."
:"Enter your account password to "+actionWord+" this record.";
msg.style.color="#374151";
const input=document.createElement("input");
input.type="password";
input.placeholder="Account Password";
input.className="password-input";
const area=document.createElement("div");
area.className="password-buttons";
const verify=document.createElement("button");
verify.textContent="Verify";
const cancel=document.createElement("button");
cancel.textContent="Cancel";
cancel.className="password-cancel";
const close=()=>{
overlay.remove();
popup.remove()
};
cancel.onclick=()=>{
close();
resolve(false)
};
verify.onclick=async()=>{
const password=input.value;
if(!password){
await logAccountAction(
    actionType,
    recordNo,
    "incorrect_password",
    actionDetails
);close();
showMessage("Incorrect password.");
resolve(false);
return
}
const email=await getCurrentUserEmail();
if(!email){
close();
showMessage("Could not identify the logged-in account.");
resolve(false);
return
}
verify.disabled=true;
cancel.disabled=true;
verify.textContent="Verifying...";
try{
const r=await fetch("/api/verify-password",{

method:"POST",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify({
email:email,
password:password
})

});
const x=await r.json();
if(!r.ok){
console.error("PASSWORD VERIFICATION ERROR:",x);

await logAccountAction(
    actionType,
    recordNo,
    "incorrect_password",
    actionDetails
);

close();
showMessage("Incorrect password.");
resolve(false);
return
}
await logAccountAction(
    actionType,
    recordNo,
    "correct_password",
    actionDetails
);

close();

resolve(true)
}catch(e){
console.error("PASSWORD VERIFICATION ERROR:",e);
close();
showMessage("Could not verify password.");
resolve(false)
}
};
input.addEventListener("keydown",e=>{
if(e.key==="Enter"){
e.preventDefault();
verify.click()
}
if(e.key==="Escape"){
e.preventDefault();
cancel.click()
}
});
area.append(verify,cancel);
popup.append(title,msg,input,area);
document.body.append(overlay,popup);
input.focus()
})
}

function logout(){
localStorage.removeItem("access_token");
localStorage.removeItem("refresh_token");
localStorage.removeItem("user");
window.location.href="/login"
}