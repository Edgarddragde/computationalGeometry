const points = []

function drawPoint(x, y) {
  const canvas = document.getElementById("myCanvas");
  const ctx = canvas.getContext("2d");
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, 2*Math.PI);
  ctx.fillStyle = "red";
  ctx.fill();
  ctx.stroke();
}

function reDraw() {
  const canvas = document.getElementById("myCanvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.log("nothing to draw in");
    return;
  }

  for (let i = 0; i < points.length; i++) {
    drawPoint(points[i][0], points[i][1]);
  }
  return;
}


function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const canvas = document.getElementById("myCanvas");

  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;

  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  reDraw();
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
document.addEventListener("click", function(event) {
  console.log(event)
  drawPoint(event.x, event.y);
  points.push([event.x, event.y]);
});


