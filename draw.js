const points = [];
const canvas = document.getElementById("myCanvas");
const ctx = canvas.getContext("2d");
const scale = 50;
let clickmode_controller = null;


function worldToCanvas(x, y) {
  const originX = canvas.clientWidth / 2;
  const originY = canvas.clientHeight / 2;
  return { x: originX + x * scale, y: originY - y * scale };
}

function canvasToWorld(x, y) {
  const originX = canvas.clientWidth / 2;
  const originY = canvas.clientHeight / 2;

  return { x: (x - originX) / scale, y: (originY - y) / scale };
}


function drawPoint(x, y) {
  const canvasPoint = worldToCanvas(x, y);
  ctx.beginPath();
  ctx.arc(canvasPoint.x, canvasPoint.y, 3, 0, 2*Math.PI);
  ctx.fillStyle = "red";
  ctx.fill();
}

function drawAxes() {
  const originX = canvas.clientWidth / 2;
  const originY = canvas.clientHeight / 2;

  ctx.beginPath();
  ctx.moveTo(0, originY);
  ctx.lineTo(canvas.clientWidth, originY);
  
  ctx.moveTo(originX, 0);
  ctx.lineTo(originX, canvas.clientHeight);
  ctx.strokeStyle = "white";
  ctx.lineWidth = 1;
  ctx.stroke();
}


function reDraw() {
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  drawAxes();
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

function click_points_mode() {
  if (clickmode_controller) {
    clickmode_controller.abort();
  }
  clickmode_controller = new AbortController();

  document.addEventListener("click", function(event) {
    const rect = canvas.getBoundingClientRect();
    const canvasX = event.clientX - rect.left;
    const canvasY = event.clientY - rect.top;
    const point = canvasToWorld(canvasX, canvasY);

    points.push([point.x, point.y]);
    reDraw();
    console.log("World point:", point);
  }, {signal: clickmode_controller.signal});
}


resizeCanvas();
window.addEventListener("resize", resizeCanvas);


document.addEventListener("keydown", function(event) {
  console.log(event)
  if (event.key == "Escape") {
    if (clickmode_controller && !clickmode_controller.signal.aborted) {
      clickmode_controller.abort();
      console.log("in normal mode now, can now select points")
    } else {
      console.log("already in normal mode");
    }
  } else if (event.key == "c") {
    console.log("click mode")
    click_points_mode();
  }
});

