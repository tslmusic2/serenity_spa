



const navContainer = document.getElementById('nav-container')

window.addEventListener('scroll', () => {
    navContainer.classList.toggle('scrolled', window.scrollY > 50)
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