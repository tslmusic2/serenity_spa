




const navToggle = document.getElementById("nav-toggle")
//pops up the hamburger menu out on click
if (navToggle) {
    navToggle.addEventListener('click', () => {

        const isOpen = navToggle.getAttribute('aria-expanded') === 'true'

        //if menu is open  then close it
        if (isOpen) {
            navToggle.setAttribute('aria-expanded', 'false')
        } else {   //if menu is closed then open it
            navToggle.setAttribute('aria-expanded', 'true')
        }
    })
}

//drops the popup nav menu when user clicks anywhere
document.addEventListener('click', (e) => {

    if (navToggle && !navContainer.contains(e.target)) {
        navToggle.setAttribute('aria-expanded', 'false')
    }
})

//drops the popup nav menu when user hits esc
document.addEventListener('keydown', (e) => {

    if (
        e.key === 'Escape' &&
        navToggle?.getAttribute('aria-expanded') === 'true'
    ) {
        navToggle.setAttribute('aria-expanded', 'false')
        navToggle.focus()
    }
})


//shrinks the nav bar when user starts scrolling
const navContainer = document.getElementById('nav-container')

window.addEventListener('scroll', () => {
    navContainer.classList.toggle('scrolled', window.scrollY > 50)
})


/*
//=========Contact form submission ====================================
const response = await fetch('http://localhost:8000/api/contact', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Protection': '1'
    },
    body: JSON.stringify(formData)
})
*/



//========== Post auth login =========================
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