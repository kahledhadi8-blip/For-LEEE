document.addEventListener('DOMContentLoaded', function () {
    const intro = document.getElementById('introGame');
    const page = document.getElementById('lovePage');
    const one = document.getElementById('questionOne');
    const two = document.getElementById('questionTwo');
    const feedback = document.getElementById('introFeedback');
    const reveal = document.getElementById('appReveal');
    const finalReveal = document.getElementById('finalReveal');
    const arena = document.getElementById('answerArena');
    const no = document.getElementById('answerNo');

    function celebrate() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const layer = document.createElement('div');
        layer.className = 'celebration';
        layer.setAttribute('aria-hidden', 'true');
        const symbols = [String.fromCodePoint(0x1F499), String.fromCodePoint(0x2B50), String.fromCodePoint(0x2728)];
        for (let i = 0; i < 55; i++) {
            const particle = document.createElement('span');
            particle.textContent = symbols[i % symbols.length];
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 0.8 + 's';
            particle.style.fontSize = (16 + Math.random() * 20) + 'px';
            layer.appendChild(particle);
        }
        document.body.appendChild(layer);
        setTimeout(() => layer.remove(), 4200);
    }

    document.querySelectorAll('#appChoices button').forEach(button => {
        button.addEventListener('click', () => {
            feedback.textContent = String.fromCodePoint(0x1F620) + ' Wrong answer! You chose ' + button.textContent.trim() + ' for who???. mmmm';
            reveal.prepend(feedback);
            reveal.hidden = false;
            document.querySelectorAll('#appChoices button').forEach(choice => { choice.disabled = true; });
            document.getElementById('nextQuestion').focus();
        });
    });
    document.getElementById('nextQuestion').addEventListener('click', () => {
        one.hidden = true;
        two.hidden = false;
        feedback.textContent = '';
        document.getElementById('answerYes').focus();
    });
    function dodgeNo(event) {
        if (intro.hidden || two.hidden || arena.hidden) return;
        const rect = no.getBoundingClientRect();
        const distance = Math.hypot(event.clientX - (rect.left + rect.width / 2),
                                    event.clientY - (rect.top + rect.height / 2));
        if (distance > 95) return;
        const bounds = arena.getBoundingClientRect();
        const yes = document.getElementById('answerYes').getBoundingClientRect();
        const maxX = Math.max(0, arena.clientWidth - no.offsetWidth);
        const maxY = Math.max(0, arena.clientHeight - no.offsetHeight);
        const positions = [[0, 0], [maxX, 0], [0, maxY], [maxX, maxY], [maxX / 2, 0], [maxX / 2, maxY]];
        const candidates = positions.filter(([x, y]) => {
            const left = bounds.left + x;
            const top = bounds.top + y;
            return left + rect.width + 8 < yes.left || left > yes.right + 8 ||
                   top + rect.height + 8 < yes.top || top > yes.bottom + 8;
        });
        const ranked = (candidates.length ? candidates : positions).map(([x, y]) => ({
            x, y,
            distance: Math.hypot(bounds.left + x + rect.width / 2 - event.clientX,
                                 bounds.top + y + rect.height / 2 - event.clientY)
        })).sort((a, b) => b.distance - a.distance);
        no.style.left = ranked[0].x + 'px';
        no.style.top = ranked[0].y + 'px';
    }
    document.addEventListener('pointermove', dodgeNo, { passive: true });
    document.addEventListener('pointerdown', event => {
        if (event.pointerType === 'touch') dodgeNo(event);
    }, { passive: true });
    function finishAnswer(message) {
        document.getElementById('finalMessage').textContent = message;
        finalReveal.hidden = false;
        arena.hidden = true;
        document.getElementById('enterPage').focus();
    }
    document.getElementById('answerYes').addEventListener('click', () => {
        finishAnswer('You made my day!');
        celebrate();
    });
    no.addEventListener('click', () => finishAnswer('Thank you for being honest.'));
    document.getElementById('enterPage').addEventListener('click', () => {
        intro.hidden = true;
        page.hidden = false;
        window.scrollTo(0, 0);
        const heading = page.querySelector('h1');
        heading.tabIndex = -1;
        heading.focus();
        celebrate();
    });
    const numberGame = document.getElementById('numberGame');
    const numberInput = document.getElementById('numberInput');
    const numberFeedback = document.getElementById('numberFeedback');
    document.querySelectorAll('[data-digit]').forEach(button => {
        button.addEventListener('click', () => {
            if (numberInput.value.length < 4) numberInput.value += button.dataset.digit;
            numberFeedback.textContent = '';
        });
    });
    numberInput.addEventListener('input', () => {
        numberInput.value = numberInput.value.replace(/[^0-9]/g, '').slice(0, 4);
        numberFeedback.textContent = '';
    });
    document.getElementById('numberClear').addEventListener('click', () => {
        numberInput.value = '';
        numberFeedback.textContent = '';
        numberInput.focus();
    });
    document.getElementById('numberForm').addEventListener('submit', event => {
        event.preventDefault();
        if (numberInput.value === '6116') {
            numberGame.hidden = true;
            intro.hidden = false;
            document.getElementById('introTitle').tabIndex = -1;
            document.getElementById('introTitle').focus();
            celebrate();
        } else {
            numberFeedback.textContent = String.fromCodePoint(0x1F620) + ' mmmm';
            numberInput.value = '';
            numberInput.focus();
        }
    });
});
