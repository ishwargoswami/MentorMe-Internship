// /* SignUp.jsx */
import React, { useState } from "react";
import "./SignUp.css";
import Vector from ".././assets/girl.png";
import { useNavigate } from "react-router-dom";
import axios from 'axios';
import { toast } from "react-toastify";

const SignUp = () => {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isMentor, setIsMentor] = useState(true);
  const [conPassword, setConPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [work, setWork] = useState("");
  const [redirect, setRedirect] = useState(false);
  const navigate = useNavigate();

  const validatePassword = (password) => {
    const minLength = password.length >= 8;
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[!@#$%^&*]/.test(password);
    
    return minLength && hasLower && hasUpper && hasNumber && hasSpecial;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== conPassword) {
      toast.warning("Passwords do not match");
      return;
    }

    if (!validatePassword(password)) {
      toast.warning("Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character (!@#$%^&*)");
      return;
    }

    if (!phone) {
      toast.warning("Phone number is required");
      return;
    }

    try {
      const response = await axios.post('http://localhost:5000/register', {
        email,
        username,
        password,
        conPassword,
        phone,
        work: work || '', // Optional field
        role: isMentor ? 'mentor' : 'mentee'
      });

      if (response.data.status === "success" && response.data.message.includes("User registered successfully")) {
        toast.success("Registered Successfully! Please Login Now!");
        setTimeout(()=>{navigate("/login")},2000);
        setRedirect(true);
      }
    } catch (error) {
      console.log(error);
      
      // Show specific error message if available
      if (error.response && error.response.data) {
        if (error.response.data.details) {
          // Show validation errors
          const errorMessages = error.response.data.details.map(detail => detail.message).join(', ');
          toast.error(errorMessages);
        } else if (error.response.data.message) {
          toast.error(error.response.data.message);
        } else {
          toast.error("Registration Failed! Try Again Later.");
        }
      } else {
        toast.error("Registration Failed! Please check your connection and try again.");
      }
    }
  }

  if (redirect) {
    navigate('/Login');
  }

  return (
    <div className="signup-container">
      <div className="left">
        <h1 onClick={() => navigate("/home")}>MentorMe</h1>
        <p>Getting Started With Us!</p> {/* Added text below Mentor Me */}
        <img src={Vector} alt="MentorMe Logo" />
      </div>

      <div className="right">
        <div className="welcome-text">
          <h1>Welcome</h1> {/* Moved text to top of right div */}
        </div>
        <div className="options">
          <div className={`underline ${isMentor ? "mentor" : "mentee"}`}></div>
          <p
            className={isMentor ? "active" : ""}
            onClick={() => setIsMentor(true)}
          >
            I'm Mentor
          </p>
          <p
            className={!isMentor ? "active" : ""}
            onClick={() => setIsMentor(false)}
          >
            I'm Mentee
          </p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <input
              type="email"
              id="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              type="text"
              id="username"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              type="tel"
              id="phone"
              placeholder="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              type="text"
              id="work"
              placeholder="Work/Profession (Optional)"
              value={work}
              onChange={(e) => setWork(e.target.value)}
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              id="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              id="con-password"
              placeholder="Confirm Password"
              value={conPassword}
              onChange={(e) => setConPassword(e.target.value)}
              required
            />
          </div>
          <div className="sign-btn">
            <button type="submit" style={{ width: "559.067px", height: "50px" }}>Create Account</button>
          </div>
        </form>
        <div className="login-link">
          <p>
            Already have an account?{" "}
            <span onClick={() => navigate("/Login")}>Login</span>
          </p>
        </div>
      </div>
    </div>
  )
};

export default SignUp;
