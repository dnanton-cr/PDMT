# El Pan de mi Tata

Tienda en línea (`index.html`) y panel de mantenimiento (`admin.html`). HTML, CSS y JavaScript sin compilación.

## Probar en su computadora
Se necesita un servidor local (abrir el archivo con doble clic no funciona):

    npx serve .        # o:  python -m http.server 8000

Sin Firebase configurado funciona en **modo demostración**.

## 1. Firebase (base de datos y acceso)
1. En https://console.firebase.google.com cree un proyecto.
2. **Firestore Database** > Crear base de datos (modo producción).
3. **Authentication** > Método de acceso > habilite *Correo electrónico/contraseña* > pestaña Usuarios > Agregar usuario (el suyo).
4. Copie el **UID** de ese usuario. En Firestore cree la colección `admins` y un documento cuyo ID sea el UID (cualquier campo, p. ej. `nombre`).
5. **Firestore > Reglas**: pegue el contenido de `firestore.rules` y publique. **Sin este paso la app no es segura ni funciona.**
6. Configuración del proyecto > Sus apps > Web (`</>`): copie los valores en `js/config.js`.
   Estas claves web pueden estar en GitHub; la protección la dan las reglas.

## 2. GitHub
Cree un repositorio y suba el contenido de esta carpeta (botón *Add file > Upload files*), o:

    git init && git add . && git commit -m "Tienda El Pan de mi Tata"
    git branch -M main
    git remote add origin https://github.com/SU-USUARIO/pan-de-mi-tata.git
    git push -u origin main

## 3. Publicar
**Vercel:** en https://vercel.com elija *Add New > Project*, importe el repositorio, Framework *Other*, sin comando de compilación, y *Deploy*. Cada cambio en GitHub se publica solo.
Atención: el plan gratuito (Hobby) de Vercel es para uso personal no comercial. Para vender corresponde el plan Pro.

**Alternativa sin costo, Firebase Hosting:**

    npm install -g firebase-tools
    firebase login
    firebase deploy --project SU-PROYECTO

Si usa un dominio nuevo, agréguelo en Authentication > Configuración > Dominios autorizados.

## 4. Primer uso
Entre a `/admin.html` > **Cargar productos iniciales**, ponga precios y fotos, y en **Ajustes** el WhatsApp y el costo de envío.

## Cómo funciona
- El público ve solo productos activos y puede crear pedidos; no puede leer pedidos ni datos de clientes.
- Cada cliente ve sus pedidos anteriores en su propio dispositivo. El historial completo está en el panel.
- Las fotos se comprimen y se guardan en Firestore (Firebase Storage exige el plan de pago Blaze).
- Los pedidos en línea no cobran. El panel avisa si el precio de un pedido no coincide con el catálogo.
- Cualquiera puede enviar pedidos falsos; si ocurre, active **App Check** en Firebase.
