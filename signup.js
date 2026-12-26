module.exports = (req, res, SUPABASE_URL, SUPABASE_KEY) => {

    res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8"
    });

    res.end(`
<!DOCTYPE html>
<html>

<head>

    <meta charset="UTF-8">

    <title>Anushka Enterprises - Sign Up</title>

    <style>

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            font-family: Arial, sans-serif;
            background: #f2f2f2;

            display: flex;
            justify-content: center;
            align-items: center;

            min-height: 100vh;
        }

        .signup-box {
            width: 380px;
            background: white;

            padding: 40px;

            border-radius: 15px;

            box-shadow: 0 5px 25px rgba(0,0,0,0.15);

            text-align: center;
        }

        h1 {
            margin: 0 0 10px;
        }

        h2 {
            margin-bottom: 25px;
        }

        input {
            width: 100%;

            padding: 13px;

            margin-bottom: 15px;

            border: 1px solid #ccc;

            border-radius: 7px;

            font-size: 15px;
        }

        button {
            width: 100%;

            padding: 13px;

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

<div class="signup-box">

    <h1>Anushka Enterprises</h1>

    <h2>Create Account</h2>


    <input
        type="text"
        id="name"
        placeholder="Full Name"
    >


    <input
        type="email"
        id="email"
        placeholder="Email"
    >


    <input
        type="password"
        id="password"
        placeholder="Password"
    >


    <button onclick="signup()">
        Create Account
    </button>


    <p id="message"></p>


    <a href="/login">
        Already have an account? Login
    </a>

</div>


<script>




async function signup() {

    const name =
        document.getElementById("name").value.trim();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    const message =
        document.getElementById("message");


    if (!name || !email || !password) {

        message.textContent =
            "Please fill in all fields.";

        return;
    }


    if (password.length < 6) {

        message.textContent =
            "Password must be at least 6 characters.";

        return;
    }


    message.textContent =
        "Creating account...";


    try {

        const response = await fetch(
    "/api/signup",

    {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({

            email: email,

            password: password,

            name: name

        })
    }
);


        const data = await response.json();


        if (!response.ok) {

            message.textContent =
                data.error_description ||
                data.msg ||
                "Signup failed.";

            return;
        }


        if (!data.access_token) {

            message.textContent =
                "Account created! Please check your email to confirm your account.";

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