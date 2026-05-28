"""
@package app
@description Aplicación backend del panel Akubox (FastAPI).

@layout
    main.py      -> creación de la app FastAPI, montaje de estáticos y arranque
    core/        -> utilidades transversales (auth JWT)
    db/          -> capa de datos SQLite (conexión + CRUD de dispositivos)
    models/      -> esquemas Pydantic de entrada/salida de la API
    services/    -> clientes de servicios externos (AkuvoxClient)
    routers/     -> endpoints REST agrupados por recurso
"""
