module.exports = (req, res, SUPABASE_URL, SUPABASE_KEY) => {

    res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8"
    });

    res.end(`
<!DOCTYPE html>

<html>

<head>

    <meta charset="UTF-8">

    <title>Anushka Enterprises - Login</title>

    <style>

        body {
            margin: 0;
            font-family: Arial, sans-serif;
            background: #f2f2f2;

            display: flex;
            justify-content: center;
            align-items: center;

            height: 100vh;
        }

        .box {
            width: 380px;
            background: white;

            padding: 40px;

            border-radius: 15px;

            box-shadow: 0 5px 25px rgba(0,0,0,0.15);

            text-align: center;
        }

        h1 {
            margin-bottom: 10px;
        }

        input {
            width: 100%;
            padding: 13px;

            margin: 8px 0;

            box-sizing: border-box;

            border: 1px solid #ccc;
            border-radius: 7px;

            font-size: 15px;
        }

        button {
            width: 100%;
            padding: 13px;

            margin-top: 10px;

            border: none;
            border-radius: 7px;

            background: #111;
            color: white;

            font-size: 16px;

            cursor: pointer;
        }

        button:hover {
            background: #333;
        }

        #message {
            margin-top: 15px;
        }

        a {
            display: block;
            margin-top: 20px;

            color: #0066cc;
            text-decoration: none;
        }

    </style>

</head>


<body>

<div class="box">

    <h1>Anushka Enterprises</h1>

    <h2>Login</h2>

<input 
    type="email" 
    id="email" 
    placeholder="Email"
    onkeydown="handleLoginEnter(event)"
>

<input 
    type="password" 
    id="password" 
    placeholder="Password"
    onkeydown="handleLoginEnter(event)"
>

    <button onclick="login()">
        Login
    </button>

    <p id="message"></p>

    <a href="/signup">
        Don't have an account? Sign Up
    </a>

</div>


<script>




function handleLoginEnter(event){

    if(event.key === "Enter"){

        login();

    }

}


async function login() {

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    const message =
        document.getElementById("message");


    if (!email || !password) {

        message.textContent =
            "Please enter email and password.";

        return;
    }


    message.textContent = "Logging in...";


    try {

        const response = await fetch(
    "/api/login",

            {
                method: "POST",

                headers: {
    "Content-Type": "application/json"
},

                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );


        const data = await response.json();


        if (!response.ok) {

            message.textContent =
                data.error_description ||
                data.msg ||
                "Login failed.";

            return;
        }


        localStorage.setItem(
            "access_token",
            data.access_token
        );


        localStorage.setItem(
            "refresh_token",
            data.refresh_token
        );


        localStorage.setItem(
            "user",
            JSON.stringify(data.user)
        );


        window.location.href = "/main";


    } catch (error) {

        console.error(error);

        message.textContent =
            "Could not connect to Supabase.";

    }

}

</script>

</body>

</html>
    `);
};