# Bitácora Altamar

Tarjeta de sellos de Tatuajes Altamar. Cada cliente tiene un link con su tarjeta, que se le manda por WhatsApp. El tatuador le escanea el QR con la cámara del celu y le suma el sello.

- La página está en GitHub Pages (`index.html` = panel del local, `tarjeta.html?t=...` = tarjeta del cliente).
- Los datos se guardan en Supabase (plan gratis).

## Reglas

- Cada tatuaje = 1 sello. 5 sellos completan la tarjeta.
- Tarjeta 1: 30% de descuento. Completada en 12 meses → pasa a la tarjeta 2.
- Tarjeta 2: 50% de descuento. Completada en 18 meses → pasa a la tarjeta 3.
- Tarjeta 3: tatuaje chico o mediano gratis (para uso propio o para regalar), si se completa en 24 meses.
- Si se completa tarde, el premio se gana igual pero se vuelve a la tarjeta 1.
- El premio se usa en la sesión siguiente; en el panel se marca "Ya lo usó".

Las reglas viven en la función `sumar_sello` de `supabase/esquema.sql` (y los plazos, para mostrar, en `js/reglas.js`).

## Ponerlo en marcha (una sola vez)

1. En supabase.com: crear un proyecto.
2. **SQL Editor → New query**: pegar `supabase/esquema.sql`, cambiar `CAMBIAR@mail.com` por el mail del tatuador y tocar **Run**.
3. **Authentication → Users → Add user → Create new user**: ese mismo mail y una contraseña (tildar "Auto Confirm User").
4. **Authentication → Sign In / Providers**: apagar "Allow new users to sign up", así nadie más se puede crear cuenta.
5. **Project Settings → API**: copiar la Project URL y la anon public key en `js/config.js`. (La `service_role` no va nunca acá.)

Para sumar otro tatuador: agregar su mail en la tabla `staff` (Table Editor) y crearle el usuario como en el paso 3.

## Probarlo en la compu

```
python -m http.server 8000
```

y abrir `http://localhost:8000`. Tests: `npm test`.
