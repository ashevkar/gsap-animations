window.onload = function() {
  const gallery = document.querySelector('.gallery');
  const previewImage = document.querySelector('.preview-img img');

  //as the mouse moves, the image will rotate
  document.addEventListener('mousemove', function(event) {
    const x = event.clientX;
    const y = event.clientY;

    // Calculate the rotation angles based on mouse position
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    // Calculate the percentage of mouse position relative to the center of the screen
    const precentX = (y - centerY) / centerY; 
    const percentY = (x - centerX) / centerX ; 

    const rotateX = 55 + precentX * 5;
    const rotateY = percentY * 5;

    gsap.to(gallery, {
      duration: 1,
      ease: "power2.out",
      rotateX: rotateX,
      rotateY: rotateY,
      xPercent: -50,
      overwrite: "auto"
    });
});
    for(let i = 0; i < 150; i++) {
        const item = document.createElement('div');
        item.classList.add('item');
        const img = document.createElement('img');
        img.src = "./images/0" + ((i % 14) + 1) + ".png";
        item.appendChild(img);
        gallery.appendChild(item);
    }
    const items = document.querySelectorAll('.item');
    const totalItems = items.length;
    const angleIncrement = 360 / totalItems;

    items.forEach((item, index) => {
        gsap.set(item, {
            rotateY: index * angleIncrement,
            rotateZ: index * angleIncrement - 90,
            transformOrigin: "50% 400px"
        });
        item.addEventListener('mouseover', function() {
            const imageInsideItem = item.querySelector('img');
            previewImage.src = imageInsideItem.src;
            gsap.to(item, {
                x:10,
                y:10,
                z:10,
                duration: 0.5,
                ease: "power2.out"
            });
        });
        item.addEventListener('mouseout', function() {
            previewImage.src = "./images/01.png";
            gsap.to(item, {
                x:0,
                y:0,
                z:0,
                duration: 0.5,
                ease: "power2.out"
            });
        });
    });
    ScrollTrigger.create({
        trigger: "body",
        start: "top top",

        end: "bottom bottom",
        scrub: 2,
        onRefresh: setupRotation,
        onUpdate: (self) => {
            const rotationProgress = self.progress * 360;
            items.forEach((item, index) => {
                const currentAngle = index * angleIncrement - 90 - rotationProgress;
                gsap.to(item, {
                    rotateZ: currentAngle,
                    duration: 1,
                    ease: "power2.out",
                    overwrite: "auto"
                });
            });
        },
    });
};

function setupRotation() {
    const items = document.querySelectorAll('.item');
    const totalItems = items.length;
    const angleIncrement = 360 / totalItems;

    items.forEach((item, index) => {
        const currentAngle = index * angleIncrement - 90;
        gsap.set(item, {
            rotateY: index * angleIncrement,
            rotateZ: currentAngle,
            transformOrigin: "50% 400px"
        });
    });
}