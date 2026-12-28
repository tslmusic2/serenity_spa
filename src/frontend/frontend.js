



const navContainer = document.getElementById('nav-container')

window.addEventListener('scroll', () => {
    navContainer.classList.toggle('scrolled', window.scrollY > 50)
})


//=========Contact form submission ====================================
const response = await fetch('http://localhost:8000/api/contact', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Protection': '1'
    },
    body: JSON.stringify(formData)
})

// frontend post auth login
/*
const response = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Protection': '1'
    },
    body: JSON.stringify({
        email,
        password
    })
})
    */