import * as XLSX from 'xlsx'

export interface UserImportData {
  full_name: string
  email: string
  phone?: string
  document_id?: string
  password: string
  role: 'acudiente' | 'admin' | 'super_admin'
  student_id?: string
}

/**
 * Genera y descarga un archivo Excel template para importar usuarios
 */
export const downloadUserTemplate = () => {
  const template = [
    {
      'Nombre Completo': 'Juan Pérez García',
      'Correo': 'juan.perez@gmail.com',
      'Teléfono': '3101234567',
      'Documento': '1088123456',
      'Contraseña Provisional': 'Temporal123!',
      'Rol': 'acudiente',
      'ID Estudiante (opcional)': '785ca22e-8c9b-4591-81f2-98e31b487a5e'
    },
    {
      'Nombre Completo': 'María González López',
      'Correo': 'maria.gonzalez@gmail.com',
      'Teléfono': '3109876543',
      'Documento': '1088654321',
      'Contraseña Provisional': 'Admin123!',
      'Rol': 'admin',
      'ID Estudiante (opcional)': ''
    }
  ]

  const worksheet = XLSX.utils.json_to_sheet(template)
  
  // Ajustar ancho de columnas
  worksheet['!cols'] = [
    { wch: 20 },
    { wch: 25 },
    { wch: 15 },
    { wch: 15 },
    { wch: 20 },
    { wch: 12 },
    { wch: 40 }
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Usuarios')

  // Agregar hoja de instrucciones
  const instructionsSheet = XLSX.utils.aoa_to_sheet([
    ['INSTRUCCIONES PARA IMPORTAR USUARIOS'],
    [''],
    ['Campos obligatorios:'],
    ['- Nombre Completo: Nombre y apellido del usuario'],
    ['- Correo: Email válido (debe ser único)'],
    ['- Contraseña Provisional: Mínimo 6 caracteres'],
    ['- Rol: Debe ser uno de: acudiente, admin, super_admin'],
    [''],
    ['Campos opcionales:'],
    ['- Teléfono: Número de contacto'],
    ['- Documento: Cédula o documento de identidad'],
    ['- ID Estudiante: Solo aplica para acudientes (ID del estudiante a vincular)'],
    [''],
    ['Notas importantes:'],
    ['- No elimine las filas de ejemplo, modifíquelas'],
    ['- Verifique que los correos sean únicos'],
    ['- Las contraseñas provisionales serán enviadas por correo'],
    ['- Los IDs de estudiante deben existir en el sistema']
  ])

  XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instrucciones')

  XLSX.writeFile(workbook, 'plantilla_usuarios.xlsx')
}

/**
 * Parsea un archivo Excel y retorna array de usuarios
 */
export const parseUserExcel = async (file: File): Promise<UserImportData[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = e.target?.result
        if (!data) throw new Error('No se pudo leer el archivo')

        const workbook = XLSX.read(data, { type: 'binary' })
        const worksheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json<any>(worksheet)

        if (rows.length === 0) {
          throw new Error('El archivo no contiene datos')
        }

        const users: UserImportData[] = rows
          .filter(row => row['Nombre Completo']?.trim()) // Filtrar filas vacías
          .map((row, index) => {
            const password = row['Contraseña Provisional']?.toString().trim()
            const email = row['Correo']?.toString().trim()
            const fullName = row['Nombre Completo']?.toString().trim()
            const role = row['Rol']?.toString().trim().toLowerCase()

            // Validaciones básicas
            if (!fullName) throw new Error(`Fila ${index + 2}: Nombre completo es obligatorio`)
            if (!email) throw new Error(`Fila ${index + 2}: Correo es obligatorio`)
            if (!password) throw new Error(`Fila ${index + 2}: Contraseña provisional es obligatoria`)
            if (!['acudiente', 'admin', 'super_admin'].includes(role)) {
              throw new Error(`Fila ${index + 2}: Rol debe ser acudiente, admin o super_admin`)
            }

            return {
              full_name: fullName,
              email: email,
              phone: row['Teléfono']?.toString().trim() || '',
              document_id: row['Documento']?.toString().trim() || '',
              password: password,
              role: role as 'acudiente' | 'admin' | 'super_admin',
              student_id: row['ID Estudiante (opcional)']?.toString().trim() || undefined
            }
          })

        resolve(users)
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => reject(new Error('Error al leer el archivo'))
    reader.readAsBinaryString(file)
  })
}

/**
 * Valida que no haya usuarios duplicados por email
 */
export const validateUniqueEmails = (users: UserImportData[]): string | null => {
  const emails = users.map(u => u.email.toLowerCase())
  const duplicates = emails.filter((email, index) => emails.indexOf(email) !== index)

  if (duplicates.length > 0) {
    return `Correos duplicados en el archivo: ${[...new Set(duplicates)].join(', ')}`
  }

  return null
}
