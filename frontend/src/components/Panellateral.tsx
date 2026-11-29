import type { ReactNode } from "react";

export type Seccion = "inicio" | "grupos" | "reuniones" | "usuarios";

type PanellateralProps = {
    nombreUsuario: string;
    esAdminSistema: boolean;
    seccion: Seccion;
    onCambiarSeccion: (seccion: Seccion) => void;
    onLogout: () => void;
};

const trazo = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
};

const ICONOS: Record<Seccion, ReactNode> = {
    inicio: (
        <svg {...trazo}>
            <path d="M22 22L2 22" />
            <path d="M2 11L10.1259 4.49931C11.2216 3.62279 12.7784 3.62279 13.8741 4.49931L22 11" />
            <path d="M15.5 5.5V3.5C15.5 3.22386 15.7239 3 16 3H18.5C18.7761 3 19 3.22386 19 3.5V8.5" />
            <path d="M4 22V9.5" />
            <path d="M20 22V9.5" />
            <path d="M15 22V17C15 15.5858 15 14.8787 14.5607 14.4393C14.1213 14 13.4142 14 12 14C10.5858 14 9.87868 14 9.43934 14.4393C9 14.8787 9 15.5858 9 17V22" />
            <path d="M14 9.5C14 10.6046 13.1046 11.5 12 11.5C10.8954 11.5 10 10.6046 10 9.5C10 8.39543 10.8954 7.5 12 7.5C13.1046 7.5 14 8.39543 14 9.5Z" />
        </svg>
    ),
    grupos: (
        <svg {...trazo}>
            <circle cx="9" cy="6" r="4" />
            <path d="M15 9C16.6569 9 18 7.65685 18 6C18 4.34315 16.6569 3 15 3" />
            <ellipse cx="9" cy="17" rx="7" ry="4" />
            <path d="M18 14C19.7542 14.3847 21 15.3589 21 16.5C21 17.5293 19.9863 18.4229 18.5 18.8704" />
        </svg>
    ),
    reuniones: (
        <svg width={18} height={18} viewBox="0 0 32 32" fill="currentColor" aria-hidden>
            <path d="M16,8.53h0a.93.93,0,1,1,.94-.93A.93.93,0,0,1,16,8.53Z" />
            <path d="M17.85,26.27H4.79a.93.93,0,0,1-.93-.93V6.67a.93.93,0,0,1,.93-.93h22.4a.93.93,0,0,1,.93.93v2.8H6.66a.93.93,0,0,0,0,1.87H28.13V16A.93.93,0,0,0,30,16V6.67a2.8,2.8,0,0,0-2.8-2.8H4.79A2.8,2.8,0,0,0,2,6.67V25.33a2.8,2.8,0,0,0,2.8,2.8H17.85a.93.93,0,0,0,0-1.87Z" />
            <path d="M29.07,20.66H27.59l.27-.27a.93.93,0,0,0-1.32-1.32l-1.21,1.21-1.2-1.2A.93.93,0,0,0,22.8,20.4l.27.27H21.61a.93.93,0,0,0-.93.93v5.6a.93.93,0,0,0,.93.93h7.47A.93.93,0,0,0,30,27.2V21.6A.93.93,0,0,0,29.07,20.66Zm-6.53,1.87h1.85v3.73H22.54Zm5.6,3.73H26.26V22.53h1.88Z" />
            <path d="M11.33,13.19a.93.93,0,0,0-.93-.93H6.66a.93.93,0,0,0-.93.93v3.73a.93.93,0,0,0,.93.93H10.4a.93.93,0,0,0,.93-.93ZM9.46,16H7.6V14.13H9.46Z" />
            <path d="M10.4,18.8H6.66a.93.93,0,0,0-.93.93v3.73a.93.93,0,0,0,.93.93H10.4a.93.93,0,0,0,.93-.93V19.73A.93.93,0,0,0,10.4,18.8Zm-.93,3.73H7.6V20.66H9.46Z" />
            <path d="M17.87,12.26H14.13a.93.93,0,0,0-.93.93v3.73a.93.93,0,0,0,.93.93h3.73a.93.93,0,0,0,.93-.93V13.19A.93.93,0,0,0,17.87,12.26ZM16.93,16H15.07V14.13h1.87Z" />
            <path d="M21.6,16.93a.93.93,0,0,0,.93-.93V14.13H24.4V16a.93.93,0,0,0,1.87,0v-2.8a.93.93,0,0,0-.93-.93H21.6a.93.93,0,0,0-.93.93V16A.93.93,0,0,0,21.6,16.93Z" />
            <path d="M17.87,18.8H14.13a.93.93,0,0,0-.93.93v3.73a.93.93,0,0,0,.93.93h3.73a.93.93,0,0,0,.93-.93V19.73A.93.93,0,0,0,17.87,18.8Zm-.93,3.73H15.07V20.66h1.87Z" />
        </svg>
        
    ),
    usuarios: (
        <svg {...trazo}>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
    ),
};

const NOMBRES: Record<Seccion, string> = {
    inicio: "Inicio",
    grupos: "Grupos",
    reuniones: "Reuniones",
    usuarios: "Usuarios",
};

export default function Panellateral({
    nombreUsuario,
    esAdminSistema,
    seccion,
    onCambiarSeccion,
    onLogout,
}: PanellateralProps) {
    const secciones: Seccion[] = esAdminSistema
        ? ["inicio", "grupos", "reuniones", "usuarios"]
        : ["inicio", "grupos", "reuniones"];
    const inicial = nombreUsuario.trim().charAt(0).toUpperCase() || "?";

    return (
        <aside className="panel-sidebar">
            <h2 className="sidebar-brand">Agenda Comunitaria</h2>

            <nav className="sidebar-nav" aria-label="Menú principal">
                {secciones.map((item) => (
                    <button
                        key={item}
                        type="button"
                        className={`sidebar-link${seccion === item ? " selected" : ""}`}
                        aria-current={seccion === item ? "page" : undefined}
                        onClick={() => onCambiarSeccion(item)}
                    >
                        {ICONOS[item]}
                        {NOMBRES[item]}
                    </button>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <span className="sidebar-avatar" aria-hidden="true">{inicial}</span>
                    <strong title={nombreUsuario}>{nombreUsuario || "Usuario"}</strong>
                </div>

                <button type="button" className="logout-button" onClick={onLogout}>
                    Cerrar sesión
                </button>
            </div>
        </aside>
    );
}
