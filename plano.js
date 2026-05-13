// =========================================================
// FIREBASE
// =========================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getDatabase,
  ref,
  set,
  get,
  onValue
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBnYP5aFbCPo_CXJCC35B02-pQ",
  authDomain: "estoescolombia-ee08a.firebaseapp.com",
  databaseURL: "https://estoescolombia-ee08a-default-rtdb.firebaseio.com",
  projectId: "estoescolombia-ee08a",
  storageBucket: "estoescolombia-ee08a.appspot.com",
  messagingSenderId: "1003515854120",
  appId: "1:1003515854120:web:f0ac30d564c6fd3df8641d",
  measurementId: "G-SBTKKEGF8V"
};

const app = initializeApp(firebaseConfig);

const db = getDatabase(app);

function dbRef(path) {
  return ref(db, path);
}

async function guardar(path, data) {
  try {
    await set(dbRef(path), data);
  } catch (e) {
    console.error("Error guardando:", e);
  }
}

async function cargar(path) {
  const snap = await get(dbRef(path));
  return snap.exists() ? snap.val() : null;
}

// =========================================================
// APP
// =========================================================

document.addEventListener("DOMContentLoaded", async () => {
        
    const loader = document.getElementById("page-loader");

  const plano = document.querySelector(".plano");

  // =========================================================
  // FIREBASE DATA
  // =========================================================

  let estadoMesas = await cargar("estadoMesas") || {};
  let posicionesMesas = await cargar("posicionesMesas") || {};
  let posicionesZonas = await cargar("posicionesZonas") || {};
  let rotacionesZonas = await cargar("rotacionesZonas") || {};

  let mesasTodas = await cargar("mesasTodas") || {};
  let zonasTodas = await cargar("zonasTodas") || {};

  // =========================================================
  // VARIABLES
  // =========================================================

  let modoEdicion = false;

  const banner = document.getElementById("bannerModoEdicion");
  const btnSave = document.getElementById("btnSave");
  const sidebar = document.getElementById("editor-sidebar");

  // =========================================================
  // IDS
  // =========================================================

  function generarIDMesa() {
    return `mesa-${Date.now()}`;
  }

  function generarIDZona() {
    return `zona-${Date.now()}`;
  }

  // =========================================================
  // CREAR MESA
  // =========================================================

  function crearMesaDesdeFirebase(id, data) {

    const mesa = document.createElement("div");

    mesa.className = "mesa";

    mesa.dataset.id = id;

    mesa.textContent = data.nombre || id;

    mesa.style.position = "absolute";

    if (posicionesMesas[id]) {

      mesa.style.top = posicionesMesas[id].top;

      mesa.style.left = posicionesMesas[id].left;
    }

    plano.appendChild(mesa);

    habilitarMesa(mesa);
  }

  // =========================================================
  // CREAR ZONA
  // =========================================================

  function crearZonaDesdeFirebase(id, data) {

    const zona = document.createElement("div");

    zona.className = "zona";

    zona.dataset.id = id;

    zona.textContent = data.nombre || "Zona";

    zona.style.position = "absolute";

    if (posicionesZonas[id]) {

      zona.style.top = posicionesZonas[id].top;

      zona.style.left = posicionesZonas[id].left;

      zona.style.width = posicionesZonas[id].width;

      zona.style.height = posicionesZonas[id].height;
    }

    plano.appendChild(zona);

    inicializarZona(zona);
  }

  // =========================================================
  // EDITAR NOMBRE
  // =========================================================

  function activarEdicionNombre(elemento, tipo) {

    if (!modoEdicion) return;

    const input = document.createElement("input");

    input.type = "text";

    input.value = elemento.textContent;

    input.style.position = "absolute";

    input.style.left = "0";

    input.style.top = "0";

    input.style.width = "100%";

    input.style.height = "100%";

    input.style.border = "none";

    input.style.outline = "none";

    input.style.textAlign = "center";

    input.style.fontSize = "inherit";

    input.style.background = "rgba(255,255,255,.8)";

    elemento.innerHTML = "";

    elemento.appendChild(input);

    input.focus();

    input.addEventListener("blur", async () => {

      const nuevoNombre = input.value.trim();

      elemento.textContent = nuevoNombre || elemento.dataset.id;

      const id = elemento.dataset.id;

      if (tipo === "mesa") {

        mesasTodas[id].nombre = elemento.textContent;

        await guardar("mesasTodas", mesasTodas);

      } else {

        zonasTodas[id].nombre = elemento.textContent;

        await guardar("zonasTodas", zonasTodas);
      }
    });

    input.addEventListener("keydown", (e) => {

      if (e.key === "Enter") {
        input.blur();
      }
    });
  }

  // =========================================================
  // MESA
  // =========================================================

  function habilitarMesa(mesa) {

    const id = mesa.dataset.id;

    if (estadoMesas[id]) {
      mesa.classList.add("ocupada");
    }

    mesa.addEventListener("click", () => {

      if (!modoEdicion) {

        mesa.classList.toggle("ocupada");

        estadoMesas[id] = mesa.classList.contains("ocupada");

        guardar("estadoMesas", estadoMesas);
      }
    });

    let isDragging = false;

    let offsetX = 0;

    let offsetY = 0;

    mesa.addEventListener("mousedown", (e) => {

      if (!modoEdicion) return;

      isDragging = true;

      offsetX = e.offsetX;

      offsetY = e.offsetY;

      mesa.style.zIndex = 1000;
    });

    document.addEventListener("mousemove", (e) => {

      if (!isDragging) return;

      const rect = plano.getBoundingClientRect();

      mesa.style.left = `${e.clientX - rect.left - offsetX}px`;

      mesa.style.top = `${e.clientY - rect.top - offsetY}px`;
    });

    document.addEventListener("mouseup", async () => {

      if (!isDragging) return;

      isDragging = false;

      mesa.style.zIndex = "";

      posicionesMesas[id] = {

        top: mesa.style.top,

        left: mesa.style.left
      };

      await guardar("posicionesMesas", posicionesMesas);
    });

    mesa.addEventListener("dblclick", () => {

      activarEdicionNombre(mesa, "mesa");
    });
  }

  // =========================================================
  // ZONA
  // =========================================================

  function inicializarZona(zona) {

    const id = zona.dataset.id;

    if (rotacionesZonas[id]) {
      zona.classList.add("rotado");
    }

    let isDragging = false;

    let offsetX = 0;

    let offsetY = 0;

    zona.addEventListener("mousedown", (e) => {

      if (!modoEdicion) return;

      isDragging = true;

      offsetX = e.clientX - zona.offsetLeft;

      offsetY = e.clientY - zona.offsetTop;
    });

    document.addEventListener("mousemove", (e) => {

      if (!isDragging) return;

      zona.style.left = `${e.clientX - offsetX}px`;

      zona.style.top = `${e.clientY - offsetY}px`;
    });

    document.addEventListener("mouseup", async () => {

      if (!isDragging) return;

      isDragging = false;

      posicionesZonas[id] = {

        top: zona.style.top,

        left: zona.style.left,

        width: zona.style.width,

        height: zona.style.height
      };

      await guardar("posicionesZonas", posicionesZonas);
    });

    zona.addEventListener("dblclick", () => {

      activarEdicionNombre(zona, "zona");
    });
  }

  // =========================================================
  // RECONSTRUIR FIREBASE
  // =========================================================

  Object.entries(mesasTodas).forEach(([id, data]) => {

    crearMesaDesdeFirebase(id, data);
  });

  // =========================================================
// TIEMPO REAL MESAS
// =========================================================

onValue(dbRef("estadoMesas"), (snapshot) => {

  const data = snapshot.val() || {};

  estadoMesas = data;

  document.querySelectorAll(".mesa").forEach(mesa => {

    const id = mesa.dataset.id;

    if (estadoMesas[id]) {
      mesa.classList.add("ocupada");
    } else {
      mesa.classList.remove("ocupada");
    }

  });

});

  Object.entries(zonasTodas).forEach(([id, data]) => {

    crearZonaDesdeFirebase(id, data);
  });

  // =========================================================
  // LOGIN
  // =========================================================

  const btnEdicion = document.getElementById("btn-edicion");

  const modal = document.getElementById("login-modal");

  const closeModal = document.querySelector(".close");

  const loginBtn = document.getElementById("login-btn");

  const errorMsg = document.getElementById("login-error");

  btnEdicion.onclick = () => {
    modal.classList.add("show");
  };

  closeModal.onclick = () => {

    modal.classList.remove("show");

    errorMsg.style.display = "none";
  };

  window.onclick = (event) => {

    if (event.target === modal) {

      modal.classList.remove("show");

      errorMsg.style.display = "none";
    }
  };

  loginBtn.onclick = () => {

    const user = document.getElementById("usuario").value;

    const pass = document.getElementById("contrasena").value;

    if (user === "admin" && pass === "12345") {

      modal.classList.remove("show");

      cambiarModoEdicion(true);

    } else {

      errorMsg.style.display = "block";
    }
  };

  // =========================================================
  // TOGGLE SIDEBAR
  // =========================================================

  document.getElementById("toggle-sidebar")
    .addEventListener("click", () => {

      sidebar.classList.toggle("visible");
    });

  // =========================================================
  // MODO EDICION
  // =========================================================

  function cambiarModoEdicion(activo) {

    modoEdicion = activo;

    plano.classList.toggle("editable", activo);

    banner.style.display = activo ? "block" : "none";

    btnSave.style.display = activo ? "inline-block" : "none";

    sidebar.style.display = activo ? "flex" : "none";

    const toggleButton =
      document.getElementById("toggle-sidebar");

    toggleButton.style.display =
      activo ? "inline-block" : "none";

    //  OCULTAR BOTON LOGIN
        const btnEdicion = document.getElementById("btn-edicion");

    btnEdicion.style.display = activo ? "none" : "inline-block";
  }

  // =========================================================
  // SAVE
  // =========================================================

  btnSave.addEventListener("click", async () => {

    loader.classList.remove("hidden");

    cambiarModoEdicion(false);

    await guardar("estadoMesas", estadoMesas);

    await guardar("posicionesMesas", posicionesMesas);

    await guardar("posicionesZonas", posicionesZonas);

    await guardar("rotacionesZonas", rotacionesZonas);

    await guardar("mesasTodas", mesasTodas);

    await guardar("zonasTodas", zonasTodas);

    setTimeout(() => location.reload(), 300);
  });

  // =========================================================
  // AGREGAR MESA
  // =========================================================

  document.getElementById("btn-add-mesa")
    .addEventListener("click", async () => {

      const id = generarIDMesa();

      mesasTodas[id] = {
        nombre: id
      };

      const mesa = document.createElement("div");

      mesa.className = "mesa";

      mesa.dataset.id = id;

      mesa.textContent = id;

      mesa.style.position = "absolute";

      mesa.style.left = "300px";

      mesa.style.top = "300px";

      plano.appendChild(mesa);

      posicionesMesas[id] = {

        top: mesa.style.top,

        left: mesa.style.left
      };

      estadoMesas[id] = false;

      await guardar("mesasTodas", mesasTodas);

      await guardar("estadoMesas", estadoMesas);

      await guardar("posicionesMesas", posicionesMesas);

      habilitarMesa(mesa);
    });

  // =========================================================
  // ELIMINAR MESA
  // =========================================================

  document.getElementById("btn-remove-mesa")
    .addEventListener("click", async () => {

      const mesas = document.querySelectorAll(".mesa");

      if (!mesas.length) return;

      const ultima = mesas[mesas.length - 1];

      const id = ultima.dataset.id;

      ultima.remove();

      delete mesasTodas[id];

      delete estadoMesas[id];

      delete posicionesMesas[id];

      await guardar("mesasTodas", mesasTodas);

      await guardar("estadoMesas", estadoMesas);

      await guardar("posicionesMesas", posicionesMesas);
    });

  // =========================================================
  // AGREGAR ZONA
  // =========================================================

  document.getElementById("btn-add-zona")
    .addEventListener("click", async () => {

      const id = generarIDZona();

      zonasTodas[id] = {
        nombre: "Nueva Zona"
      };

      const zona = document.createElement("div");

      zona.className = "zona";

      zona.dataset.id = id;

      zona.textContent = "Nueva Zona";

      zona.style.position = "absolute";

      zona.style.width = "120px";

      zona.style.height = "120px";

      zona.style.left = "500px";

      zona.style.top = "300px";

      plano.appendChild(zona);

      posicionesZonas[id] = {

        top: zona.style.top,

        left: zona.style.left,

        width: zona.style.width,

        height: zona.style.height
      };

      await guardar("zonasTodas", zonasTodas);

      await guardar("posicionesZonas", posicionesZonas);

      inicializarZona(zona);
    });

  // =========================================================
  // ELIMINAR ZONA
  // =========================================================

  document.getElementById("btn-remove-zona")
    .addEventListener("click", async () => {

      const zonas = document.querySelectorAll(".zona");

      if (!zonas.length) return;

      const ultima = zonas[zonas.length - 1];

      const id = ultima.dataset.id;

      ultima.remove();

      delete zonasTodas[id];

      delete posicionesZonas[id];

      delete rotacionesZonas[id];

      await guardar("zonasTodas", zonasTodas);

      await guardar("posicionesZonas", posicionesZonas);

      await guardar("rotacionesZonas", rotacionesZonas);
    });

    // =========================================================
    // OCULTAR LOADER
    // =========================================================

    setTimeout(() => {
        loader.classList.add("hidden");
    }, 500);

});