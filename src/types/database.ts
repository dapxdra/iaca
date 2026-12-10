export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      alertas_config: {
        Row: {
          correo_activo: boolean
          id: boolean
          proyecto_dias: number
          recordatorio_dias: number
          updated_at: string
        }
        Insert: {
          correo_activo?: boolean
          id?: boolean
          proyecto_dias?: number
          recordatorio_dias?: number
          updated_at?: string
        }
        Update: {
          correo_activo?: boolean
          id?: boolean
          proyecto_dias?: number
          recordatorio_dias?: number
          updated_at?: string
        }
        Relationships: []
      }
      alertas_estado_umbral: {
        Row: {
          clave: string
          dias: number
          updated_at: string
        }
        Insert: {
          clave: string
          dias: number
          updated_at?: string
        }
        Update: {
          clave?: string
          dias?: number
          updated_at?: string
        }
        Relationships: []
      }
      alertas_tramite_umbral: {
        Row: {
          dias: number
          estado: Database["public"]["Enums"]["tramite_estado"]
          updated_at: string
        }
        Insert: {
          dias: number
          estado: Database["public"]["Enums"]["tramite_estado"]
          updated_at?: string
        }
        Update: {
          dias?: number
          estado?: Database["public"]["Enums"]["tramite_estado"]
          updated_at?: string
        }
        Relationships: []
      }
      archivos_proyecto: {
        Row: {
          bitacora_id: string | null
          created_at: string
          id: string
          nombre_archivo: string
          proyecto_id: string
          storage_path: string
          subido_por: string | null
          subproyecto_id: string | null
          tamano_bytes: number | null
          tipo: Database["public"]["Enums"]["archivo_tipo"]
        }
        Insert: {
          bitacora_id?: string | null
          created_at?: string
          id?: string
          nombre_archivo: string
          proyecto_id: string
          storage_path: string
          subido_por?: string | null
          subproyecto_id?: string | null
          tamano_bytes?: number | null
          tipo: Database["public"]["Enums"]["archivo_tipo"]
        }
        Update: {
          bitacora_id?: string | null
          created_at?: string
          id?: string
          nombre_archivo?: string
          proyecto_id?: string
          storage_path?: string
          subido_por?: string | null
          subproyecto_id?: string | null
          tamano_bytes?: number | null
          tipo?: Database["public"]["Enums"]["archivo_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "archivos_proyecto_bitacora_id_fkey"
            columns: ["bitacora_id"]
            isOneToOne: false
            referencedRelation: "bitacora_campo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archivos_proyecto_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archivos_proyecto_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_cobros_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "archivos_proyecto_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_kpi_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "archivos_proyecto_subido_por_fkey"
            columns: ["subido_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archivos_proyecto_subproyecto_id_fkey"
            columns: ["subproyecto_id"]
            isOneToOne: false
            referencedRelation: "subproyectos"
            referencedColumns: ["id"]
          },
        ]
      }
      bitacora_campo: {
        Row: {
          actividad: string
          clima: string | null
          created_at: string
          equipo_utilizado: string | null
          evento_id: string | null
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          observaciones: string | null
          proyecto_id: string
          subproyecto_id: string | null
          trabajador_id: string
          ubicacion: unknown
        }
        Insert: {
          actividad: string
          clima?: string | null
          created_at?: string
          equipo_utilizado?: string | null
          evento_id?: string | null
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          observaciones?: string | null
          proyecto_id: string
          subproyecto_id?: string | null
          trabajador_id: string
          ubicacion?: unknown
        }
        Update: {
          actividad?: string
          clima?: string | null
          created_at?: string
          equipo_utilizado?: string | null
          evento_id?: string | null
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          observaciones?: string | null
          proyecto_id?: string
          subproyecto_id?: string | null
          trabajador_id?: string
          ubicacion?: unknown
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_campo_evento_fkey"
            columns: ["evento_id", "proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyecto_eventos"
            referencedColumns: ["id", "proyecto_id"]
          },
          {
            foreignKeyName: "bitacora_campo_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_campo_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_cobros_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "bitacora_campo_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_kpi_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "bitacora_campo_subproyecto_id_fkey"
            columns: ["subproyecto_id"]
            isOneToOne: false
            referencedRelation: "subproyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_campo_trabajador_id_fkey"
            columns: ["trabajador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bitacora_fotos: {
        Row: {
          bitacora_id: string
          created_at: string
          descripcion: string | null
          id: string
          storage_path: string
        }
        Insert: {
          bitacora_id: string
          created_at?: string
          descripcion?: string | null
          id?: string
          storage_path: string
        }
        Update: {
          bitacora_id?: string
          created_at?: string
          descripcion?: string | null
          id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_fotos_bitacora_id_fkey"
            columns: ["bitacora_id"]
            isOneToOne: false
            referencedRelation: "bitacora_campo"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          canton: string | null
          created_at: string
          created_by: string | null
          direccion: string | null
          distrito: string | null
          email: string | null
          id: string
          identificacion: string | null
          nombre: string
          notas: string | null
          provincia: string | null
          telefono: string | null
          tipo: Database["public"]["Enums"]["cliente_tipo"]
          updated_at: string
        }
        Insert: {
          canton?: string | null
          created_at?: string
          created_by?: string | null
          direccion?: string | null
          distrito?: string | null
          email?: string | null
          id?: string
          identificacion?: string | null
          nombre: string
          notas?: string | null
          provincia?: string | null
          telefono?: string | null
          tipo?: Database["public"]["Enums"]["cliente_tipo"]
          updated_at?: string
        }
        Update: {
          canton?: string | null
          created_at?: string
          created_by?: string | null
          direccion?: string | null
          distrito?: string | null
          email?: string | null
          id?: string
          identificacion?: string | null
          nombre?: string
          notas?: string | null
          provincia?: string | null
          telefono?: string | null
          tipo?: Database["public"]["Enums"]["cliente_tipo"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contacto_mensajes: {
        Row: {
          created_at: string
          email: string
          estado: Database["public"]["Enums"]["contacto_estado"]
          id: string
          ip_hash: string | null
          mensaje: string
          nombre: string
          notas: string | null
          servicio: string | null
          telefono: string | null
          ubicacion: string | null
          updated_at: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email: string
          estado?: Database["public"]["Enums"]["contacto_estado"]
          id?: string
          ip_hash?: string | null
          mensaje: string
          nombre: string
          notas?: string | null
          servicio?: string | null
          telefono?: string | null
          ubicacion?: string | null
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          estado?: Database["public"]["Enums"]["contacto_estado"]
          id?: string
          ip_hash?: string | null
          mensaje?: string
          nombre?: string
          notas?: string | null
          servicio?: string | null
          telefono?: string | null
          ubicacion?: string | null
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      notificaciones: {
        Row: {
          correo_enviado_at: string | null
          created_at: string
          dias: number
          enlace: string
          id: string
          leida_at: string | null
          mensaje: string
          proyecto_id: string
          subproyecto_estado: string | null
          subproyecto_id: string | null
          tipo: Database["public"]["Enums"]["notificacion_tipo"]
          titulo: string
          tramite_id: string | null
          usuario_id: string
        }
        Insert: {
          correo_enviado_at?: string | null
          created_at?: string
          dias: number
          enlace: string
          id?: string
          leida_at?: string | null
          mensaje: string
          proyecto_id: string
          subproyecto_estado?: string | null
          subproyecto_id?: string | null
          tipo: Database["public"]["Enums"]["notificacion_tipo"]
          titulo: string
          tramite_id?: string | null
          usuario_id: string
        }
        Update: {
          correo_enviado_at?: string | null
          created_at?: string
          dias?: number
          enlace?: string
          id?: string
          leida_at?: string | null
          mensaje?: string
          proyecto_id?: string
          subproyecto_estado?: string | null
          subproyecto_id?: string | null
          tipo?: Database["public"]["Enums"]["notificacion_tipo"]
          titulo?: string
          tramite_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_subproyecto_id_fkey"
            columns: ["subproyecto_id"]
            isOneToOne: false
            referencedRelation: "subproyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_tramite_id_fkey"
            columns: ["tramite_id"]
            isOneToOne: false
            referencedRelation: "tramites_gubernamentales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pagos: {
        Row: {
          created_at: string
          fecha_pago: string
          id: string
          metodo: Database["public"]["Enums"]["metodo_pago"]
          monto: number
          notas: string | null
          proyecto_id: string
          registrado_por: string | null
        }
        Insert: {
          created_at?: string
          fecha_pago?: string
          id?: string
          metodo?: Database["public"]["Enums"]["metodo_pago"]
          monto: number
          notas?: string | null
          proyecto_id: string
          registrado_por?: string | null
        }
        Update: {
          created_at?: string
          fecha_pago?: string
          id?: string
          metodo?: Database["public"]["Enums"]["metodo_pago"]
          monto?: number
          notas?: string | null
          proyecto_id?: string
          registrado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_cobros_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "pagos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_kpi_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "pagos_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          cliente_id: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          active?: boolean
          cliente_id?: string | null
          created_at?: string
          full_name: string
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          active?: boolean
          cliente_id?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      proyecto_eventos: {
        Row: {
          created_at: string
          created_by: string | null
          descripcion: string
          fecha: string
          id: string
          proyecto_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          descripcion: string
          fecha?: string
          id?: string
          proyecto_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descripcion?: string
          fecha?: string
          id?: string
          proyecto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proyecto_eventos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proyecto_eventos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
        ]
      }
      proyectos: {
        Row: {
          canton: string | null
          cliente_id: string
          codigo: string
          created_at: string
          created_by: string | null
          descripcion: string | null
          distrito: string | null
          entero_pagado: boolean
          entero_pagado_at: string | null
          entero_pagado_por: string | null
          estado: Database["public"]["Enums"]["proyecto_estado"]
          estado_cambiado_at: string
          fecha_entrega_real: string | null
          fecha_estimada_entrega: string | null
          fecha_inicio: string | null
          id: string
          monto_cobrar: number | null
          nombre: string
          provincia: string | null
          responsable_id: string | null
          tipo_servicio: string | null
          ubicacion: unknown
          updated_at: string
          zona: string | null
        }
        Insert: {
          canton?: string | null
          cliente_id: string
          codigo: string
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          distrito?: string | null
          entero_pagado?: boolean
          entero_pagado_at?: string | null
          entero_pagado_por?: string | null
          estado?: Database["public"]["Enums"]["proyecto_estado"]
          estado_cambiado_at?: string
          fecha_entrega_real?: string | null
          fecha_estimada_entrega?: string | null
          fecha_inicio?: string | null
          id?: string
          monto_cobrar?: number | null
          nombre: string
          provincia?: string | null
          responsable_id?: string | null
          tipo_servicio?: string | null
          ubicacion?: unknown
          updated_at?: string
          zona?: string | null
        }
        Update: {
          canton?: string | null
          cliente_id?: string
          codigo?: string
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          distrito?: string | null
          entero_pagado?: boolean
          entero_pagado_at?: string | null
          entero_pagado_por?: string | null
          estado?: Database["public"]["Enums"]["proyecto_estado"]
          estado_cambiado_at?: string
          fecha_entrega_real?: string | null
          fecha_estimada_entrega?: string | null
          fecha_inicio?: string | null
          id?: string
          monto_cobrar?: number | null
          nombre?: string
          provincia?: string | null
          responsable_id?: string | null
          tipo_servicio?: string | null
          ubicacion?: unknown
          updated_at?: string
          zona?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proyectos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proyectos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proyectos_entero_pagado_por_fkey"
            columns: ["entero_pagado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proyectos_responsable_id_fkey"
            columns: ["responsable_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      puntos_topograficos: {
        Row: {
          archivo_origen_id: string | null
          codigo_punto: string
          created_at: string
          descripcion: string | null
          elevacion: number | null
          este: number
          fuente: Database["public"]["Enums"]["punto_fuente"]
          id: string
          norte: number
          proyecto_id: string
          subproyecto_id: string | null
        }
        Insert: {
          archivo_origen_id?: string | null
          codigo_punto: string
          created_at?: string
          descripcion?: string | null
          elevacion?: number | null
          este: number
          fuente?: Database["public"]["Enums"]["punto_fuente"]
          id?: string
          norte: number
          proyecto_id: string
          subproyecto_id?: string | null
        }
        Update: {
          archivo_origen_id?: string | null
          codigo_punto?: string
          created_at?: string
          descripcion?: string | null
          elevacion?: number | null
          este?: number
          fuente?: Database["public"]["Enums"]["punto_fuente"]
          id?: string
          norte?: number
          proyecto_id?: string
          subproyecto_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_puntos_archivo"
            columns: ["archivo_origen_id"]
            isOneToOne: false
            referencedRelation: "archivos_proyecto"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "puntos_topograficos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "puntos_topograficos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_cobros_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "puntos_topograficos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_kpi_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "puntos_topograficos_subproyecto_id_fkey"
            columns: ["subproyecto_id"]
            isOneToOne: false
            referencedRelation: "subproyectos"
            referencedColumns: ["id"]
          },
        ]
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
      subproyectos: {
        Row: {
          correcciones: number
          created_at: string
          descripcion: string | null
          estado: Database["public"]["Enums"]["subproyecto_estado"]
          estado_cambiado_at: string
          estados_secundarios: Database["public"]["Enums"]["subproyecto_estado_secundario"][]
          estados_secundarios_desde: Json
          id: string
          nombre: string
          orden: number
          proyecto_id: string
          updated_at: string
        }
        Insert: {
          correcciones?: number
          created_at?: string
          descripcion?: string | null
          estado?: Database["public"]["Enums"]["subproyecto_estado"]
          estado_cambiado_at?: string
          estados_secundarios?: Database["public"]["Enums"]["subproyecto_estado_secundario"][]
          estados_secundarios_desde?: Json
          id?: string
          nombre: string
          orden?: number
          proyecto_id: string
          updated_at?: string
        }
        Update: {
          correcciones?: number
          created_at?: string
          descripcion?: string | null
          estado?: Database["public"]["Enums"]["subproyecto_estado"]
          estado_cambiado_at?: string
          estados_secundarios?: Database["public"]["Enums"]["subproyecto_estado_secundario"][]
          estados_secundarios_desde?: Json
          id?: string
          nombre?: string
          orden?: number
          proyecto_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subproyectos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subproyectos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_cobros_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "subproyectos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_kpi_proyecto"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      tramites_gubernamentales: {
        Row: {
          created_at: string
          entidad: string
          estado: Database["public"]["Enums"]["tramite_estado"]
          estado_cambiado_at: string | null
          fecha_envio: string | null
          fecha_ultima_revision: string | null
          id: string
          notas: string | null
          numero_expediente: string | null
          proyecto_id: string
          responsable_id: string | null
          subproyecto_id: string | null
          tipo_tramite: Database["public"]["Enums"]["tramite_tipo"]
          tramite_padre_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          entidad: string
          estado?: Database["public"]["Enums"]["tramite_estado"]
          estado_cambiado_at?: string | null
          fecha_envio?: string | null
          fecha_ultima_revision?: string | null
          id?: string
          notas?: string | null
          numero_expediente?: string | null
          proyecto_id: string
          responsable_id?: string | null
          subproyecto_id?: string | null
          tipo_tramite: Database["public"]["Enums"]["tramite_tipo"]
          tramite_padre_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          entidad?: string
          estado?: Database["public"]["Enums"]["tramite_estado"]
          estado_cambiado_at?: string | null
          fecha_envio?: string | null
          fecha_ultima_revision?: string | null
          id?: string
          notas?: string | null
          numero_expediente?: string | null
          proyecto_id?: string
          responsable_id?: string | null
          subproyecto_id?: string | null
          tipo_tramite?: Database["public"]["Enums"]["tramite_tipo"]
          tramite_padre_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tramites_gubernamentales_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_cobros_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_kpi_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_responsable_id_fkey"
            columns: ["responsable_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_subproyecto_fkey"
            columns: ["subproyecto_id", "proyecto_id"]
            isOneToOne: false
            referencedRelation: "subproyectos"
            referencedColumns: ["id", "proyecto_id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_tramite_padre_id_fkey"
            columns: ["tramite_padre_id"]
            isOneToOne: false
            referencedRelation: "tramites_gubernamentales"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
      vw_cobros_proyecto: {
        Row: {
          cliente_id: string | null
          codigo: string | null
          fecha_ultimo_pago: string | null
          monto_cobrar: number | null
          nombre: string | null
          proyecto_id: string | null
          saldo_pendiente: number | null
          total_pagado: number | null
        }
        Relationships: [
          {
            foreignKeyName: "proyectos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_kpi_proyecto: {
        Row: {
          codigo: string | null
          entregado_a_tiempo: boolean | null
          estado: Database["public"]["Enums"]["proyecto_estado"] | null
          fecha_entrega_real: string | null
          fecha_estimada_entrega: string | null
          fecha_inicio: string | null
          nombre: string | null
          proyecto_id: string | null
          total_entradas_bitacora: number | null
          total_puntos: number | null
          total_subproyectos: number | null
          zona: string | null
        }
        Insert: {
          codigo?: string | null
          entregado_a_tiempo?: never
          estado?: Database["public"]["Enums"]["proyecto_estado"] | null
          fecha_entrega_real?: string | null
          fecha_estimada_entrega?: string | null
          fecha_inicio?: string | null
          nombre?: string | null
          proyecto_id?: string | null
          total_entradas_bitacora?: never
          total_puntos?: never
          total_subproyectos?: never
          zona?: string | null
        }
        Update: {
          codigo?: string | null
          entregado_a_tiempo?: never
          estado?: Database["public"]["Enums"]["proyecto_estado"] | null
          fecha_entrega_real?: string | null
          fecha_estimada_entrega?: string | null
          fecha_inicio?: string | null
          nombre?: string | null
          proyecto_id?: string | null
          total_entradas_bitacora?: never
          total_puntos?: never
          total_subproyectos?: never
          zona?: string | null
        }
        Relationships: []
      }
      vw_kpi_tipo_servicio: {
        Row: {
          entregados_a_tiempo: number | null
          entregados_tarde: number | null
          promedio_dias_ciclo: number | null
          proyectos_activos: number | null
          proyectos_cerrados: number | null
          tipo_servicio: string | null
          total_proyectos: number | null
        }
        Relationships: []
      }
      vw_kpi_zona: {
        Row: {
          promedio_dias_ciclo: number | null
          proyectos_activos: number | null
          proyectos_cerrados: number | null
          total_proyectos: number | null
          zona: string | null
        }
        Relationships: []
      }
      vw_proyectos_sin_movimiento: {
        Row: {
          codigo: string | null
          dias_sin_movimiento: number | null
          estado: Database["public"]["Enums"]["proyecto_estado"] | null
          estado_cambiado_at: string | null
          id: string | null
          nombre: string | null
          responsable_id: string | null
          supera_umbral: boolean | null
          ultima_bitacora: string | null
          umbral_dias: number | null
        }
        Relationships: [
          {
            foreignKeyName: "proyectos_responsable_id_fkey"
            columns: ["responsable_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_tramites_cliente: {
        Row: {
          created_at: string | null
          entidad: string | null
          estado: Database["public"]["Enums"]["tramite_estado"] | null
          fecha_envio: string | null
          fecha_ultima_revision: string | null
          id: string | null
          numero_expediente: string | null
          proyecto_id: string | null
          subproyecto_id: string | null
          subproyecto_nombre: string | null
          tipo_tramite: Database["public"]["Enums"]["tramite_tipo"] | null
        }
        Relationships: []
      }
      vw_subproyectos_demorados: {
        Row: {
          clave: string | null
          dias_en_estado: number | null
          estado: string | null
          id: string | null
          nombre: string | null
          proyecto_codigo: string | null
          proyecto_id: string | null
          proyecto_responsable_id: string | null
          supera_umbral: boolean | null
          umbral_dias: number | null
        }
        Relationships: []
      }
      vw_tramites_sin_revision: {
        Row: {
          dias_sin_revision: number | null
          entidad: string | null
          estado: Database["public"]["Enums"]["tramite_estado"] | null
          fecha_envio: string | null
          fecha_ultima_revision: string | null
          id: string | null
          numero_expediente: string | null
          proyecto_codigo: string | null
          proyecto_id: string | null
          proyecto_nombre: string | null
          proyecto_responsable_id: string | null
          responsable_id: string | null
          supera_umbral: boolean | null
          tipo_tramite: Database["public"]["Enums"]["tramite_tipo"] | null
          umbral_dias: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tramites_gubernamentales_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_cobros_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "vw_kpi_proyecto"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "tramites_gubernamentales_responsable_id_fkey"
            columns: ["responsable_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: { Args: never; Returns: string }
      _postgis_scripts_pgsql_version: { Args: never; Returns: string }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ""?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      addauth: { Args: { "": string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      current_user_cliente_id: { Args: never; Returns: string }
      current_user_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      disablelongtransactions: { Args: never; Returns: string }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      enablelongtransactions: { Args: never; Returns: string }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      geometry: { Args: { "": string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { "": string }; Returns: unknown }
      gettransactionid: { Args: never; Returns: unknown }
      is_field_staff: { Args: never; Returns: boolean }
      is_staff: { Args: never; Returns: boolean }
      longtransactionsenabled: { Args: never; Returns: boolean }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: { Args: never; Returns: string }
      postgis_full_version: { Args: never; Returns: string }
      postgis_geos_version: { Args: never; Returns: string }
      postgis_lib_build_date: { Args: never; Returns: string }
      postgis_lib_revision: { Args: never; Returns: string }
      postgis_lib_version: { Args: never; Returns: string }
      postgis_libjson_version: { Args: never; Returns: string }
      postgis_liblwgeom_version: { Args: never; Returns: string }
      postgis_libprotobuf_version: { Args: never; Returns: string }
      postgis_libxml_version: { Args: never; Returns: string }
      postgis_proj_version: { Args: never; Returns: string }
      postgis_scripts_build_date: { Args: never; Returns: string }
      postgis_scripts_installed: { Args: never; Returns: string }
      postgis_scripts_released: { Args: never; Returns: string }
      postgis_svn_version: { Args: never; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: never; Returns: string }
      postgis_wagyu_version: { Args: never; Returns: string }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { "": string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_astext: { Args: { "": string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { "": string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { "": string }; Returns: unknown }
      st_geographyfromtext: { Args: { "": string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { "": string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { "": string }; Returns: unknown }
      st_geomfromewkt: { Args: { "": string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": string }; Returns: unknown }
      st_geomfromgml: { Args: { "": string }; Returns: unknown }
      st_geomfromkml: { Args: { "": string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { "": string }; Returns: unknown }
      st_gmltosql: { Args: { "": string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database["public"]["CompositeTypes"]["valid_detail"]
        SetofOptions: {
          from: "*"
          to: "valid_detail"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { "": string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { "": string }; Returns: unknown }
      st_mpointfromtext: { Args: { "": string }; Returns: unknown }
      st_mpolyfromtext: { Args: { "": string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { "": string }; Returns: unknown }
      st_multipointfromtext: { Args: { "": string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { "": string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { "": string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { "": string }; Returns: unknown }
      st_polygonfromtext: { Args: { "": string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        | { Args: { geog: unknown }; Returns: number }
        | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { "": string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      tramite_en_curso: {
        Args: { e: Database["public"]["Enums"]["tramite_estado"] }
        Returns: boolean
      }
      tramite_estado_secundario: {
        Args: { t: Database["public"]["Enums"]["tramite_tipo"] }
        Returns: Database["public"]["Enums"]["subproyecto_estado_secundario"]
      }
      unlockrows: { Args: { "": string }; Returns: number }
      user_id_by_email: { Args: { p_email: string }; Returns: string }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
    }
    Enums: {
      archivo_tipo: "csv" | "dwg" | "pdf" | "imagen" | "otro"
      cliente_tipo: "persona_fisica" | "persona_juridica"
      contacto_estado: "nuevo" | "leido" | "respondido" | "spam"
      metodo_pago:
        | "efectivo"
        | "sinpe_movil"
        | "transferencia"
        | "cheque"
        | "otro"
      notificacion_tipo:
        | "proyecto_sin_movimiento"
        | "tramite_sin_movimiento"
        | "subproyecto_demorado"
      proyecto_estado:
        | "contacto"
        | "cotizacion_agenda"
        | "georeferencia"
        | "calculo"
        | "dibujo"
        | "tramite"
        | "entrega"
        | "cerrado"
        | "cancelado"
      punto_fuente: "mapit_csv" | "gps" | "manual" | "postgresql_import"
      subproyecto_estado:
        | "pendiente"
        | "enviado_apt"
        | "publico_defectuoso"
        | "publico_inscrito"
        | "cancelado"
      subproyecto_estado_secundario: "mantenimiento" | "apelacion" | "visado"
      tramite_tipo:
        | "plano_catastrado"
        | "consultoria"
        | "alineamiento"
        | "visado_municipal"
        | "visado_invu"
        | "visado_mopt"
        | "visado_aya"
        | "visado_otro"
        | "mantenimiento"
        | "apelacion"
      tramite_estado:
        | "pendiente"
        | "enviado"
        | "sellado_cfia"
        | "calificacion_rn"
        | "publico_defectuoso"
        | "publico_inscrito"
        | "publico_aprobado"
        | "publico_cancelado"
        | "aprobado"
        | "rechazado"
      user_role: "admin" | "oficina" | "campo" | "cliente"
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      archivo_tipo: ["csv", "dwg", "pdf", "imagen", "otro"],
      cliente_tipo: ["persona_fisica", "persona_juridica"],
      contacto_estado: ["nuevo", "leido", "respondido", "spam"],
      metodo_pago: [
        "efectivo",
        "sinpe_movil",
        "transferencia",
        "cheque",
        "otro",
      ],
      notificacion_tipo: [
        "proyecto_sin_movimiento",
        "tramite_sin_movimiento",
        "subproyecto_demorado",
      ],
      proyecto_estado: [
        "contacto",
        "cotizacion_agenda",
        "georeferencia",
        "calculo",
        "dibujo",
        "tramite",
        "entrega",
        "cerrado",
        "cancelado",
      ],
      punto_fuente: ["mapit_csv", "gps", "manual", "postgresql_import"],
      subproyecto_estado: [
        "pendiente",
        "enviado_apt",
        "publico_defectuoso",
        "publico_inscrito",
        "cancelado",
      ],
      subproyecto_estado_secundario: ["mantenimiento", "apelacion", "visado"],
      tramite_tipo: [
        "plano_catastrado",
        "consultoria",
        "alineamiento",
        "visado_municipal",
        "visado_invu",
        "visado_mopt",
        "visado_aya",
        "visado_otro",
        "mantenimiento",
        "apelacion",
      ],
      tramite_estado: [
        "pendiente",
        "enviado",
        "sellado_cfia",
        "calificacion_rn",
        "publico_defectuoso",
        "publico_inscrito",
        "publico_aprobado",
        "publico_cancelado",
        "aprobado",
        "rechazado",
      ],
      user_role: ["admin", "oficina", "campo", "cliente"],
    },
  },
} as const
