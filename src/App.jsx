import { useState, useMemo, useRef, useEffect } from 'react'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'

// Constantes para conversión mm a px (96 DPI para pantalla/impresión)
const MM_TO_PX = 96 / 25.4 // ~3.78 px por mm

// Tamaño A4 en mm
const A4_WIDTH_MM = 210
const A4_HEIGHT_MM = 297

// Shortcodes predefinidos disponibles
const AVAILABLE_SHORTCODES = [
  { code: '{destinatario}', label: 'Destinatario' },
  { code: '{direccion}', label: 'Dirección' },
  { code: '{c_postal}', label: 'Código Postal' },
  { code: '{ciudad}', label: 'Ciudad' },
  { code: '{provincia}', label: 'Provincia' },
  { code: '{pais}', label: 'País' },
  { code: '{telefono}', label: 'Teléfono' },
  { code: '{email}', label: 'Email' },
  { code: '{referencia}', label: 'Referencia' },
  { code: '{remitente}', label: 'Remitente' },
]

function App() {
  // Estados
  const [step, setStep] = useState(1) // 1: subir, 2: mapear, 3: configurar, 4: preview
  const [data, setData] = useState([])
  const [columns, setColumns] = useState([])
  const [columnMapping, setColumnMapping] = useState({}) // { shortcode: columnName }
  const editorRef = useRef(null)
  const isEditorInitialized = useRef(false)
  const [labelConfig, setLabelConfig] = useState({
    width: 70,
    height: 35,
    marginTop: 10,
    marginLeft: 10,
    gapX: 5,
    gapY: 5,
    fontSize: 10,
    template: '<div>{destinatario}</div><div>{direccion}</div><div>{c_postal} {ciudad}</div><div>{provincia}, {pais}</div>',
    logo: null, // URL del logo (base64)
    logoOpacity: 20, // Transparencia del logo (0-100)
    logoSize: 60, // Tamaño del logo en % del área de etiqueta
    logoX: 50, // Posición X del logo (0-100%)
    logoY: 50, // Posición Y del logo (0-100%)
    paddingInner: 2, // Padding interior de cada etiqueta en mm
  })

  // Parsear archivo
  const handleFileUpload = (file) => {
    const extension = file.name.split('.').pop().toLowerCase()
    
    if (extension === 'csv') {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setData(results.data)
          setColumns(results.meta.fields || [])
          setStep(2)
        },
        error: (error) => {
          alert('Error al leer el CSV: ' + error.message)
        }
      })
    } else if (['xlsx', 'xls'].includes(extension)) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const workbook = XLSX.read(e.target.result, { type: 'array' })
          const sheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[sheetName]
          const jsonData = XLSX.utils.sheet_to_json(worksheet)
          
          if (jsonData.length > 0) {
            setData(jsonData)
            setColumns(Object.keys(jsonData[0]))
            setStep(2)
          } else {
            alert('El archivo está vacío')
          }
        } catch (error) {
          alert('Error al leer el Excel: ' + error.message)
        }
      }
      reader.readAsArrayBuffer(file)
    } else {
      alert('Formato no soportado. Use CSV o XLSX.')
    }
  }

  // Manejar carga de logo
  const handleLogoUpload = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      setLabelConfig({ ...labelConfig, logo: e.target.result })
    }
    reader.readAsDataURL(file)
  }

  // Funciones del editor de texto enriquecido
  const execCommand = (command, value = null) => {
    document.execCommand(command, false, value)
    editorRef.current?.focus()
    // Actualizar template después del comando
    setTimeout(() => {
      if (editorRef.current) {
        setLabelConfig(prev => ({ ...prev, template: editorRef.current.innerHTML }))
      }
    }, 0)
  }

  const updateTemplateFromEditor = () => {
    if (editorRef.current) {
      setLabelConfig(prev => ({ ...prev, template: editorRef.current.innerHTML }))
    }
  }

  const insertShortcode = (code) => {
    if (editorRef.current) {
      editorRef.current.focus()
      // Guardar selección actual
      const selection = window.getSelection()
      const range = selection.getRangeAt(0)
      
      // Insertar el texto
      const textNode = document.createTextNode(code)
      range.deleteContents()
      range.insertNode(textNode)
      
      // Mover cursor después del shortcode
      range.setStartAfter(textNode)
      range.setEndAfter(textNode)
      selection.removeAllRanges()
      selection.addRange(range)
      
      // Actualizar estado
      setLabelConfig(prev => ({ ...prev, template: editorRef.current.innerHTML }))
    }
  }

  // Inicializar editor solo cuando se monta o cambia de paso
  useEffect(() => {
    if (step === 3 && editorRef.current && !isEditorInitialized.current) {
      editorRef.current.innerHTML = labelConfig.template
      isEditorInitialized.current = true
    }
    if (step !== 3) {
      isEditorInitialized.current = false
    }
  }, [step])

  // Diccionario de palabras clave para auto-mapeo
  const MAPPING_KEYWORDS = {
    '{destinatario}': ['destinatario', 'nombre', 'name', 'recipient', 'cliente', 'customer', 'razon_social', 'razonsocial', 'empresa', 'company', 'contacto', 'contact'],
    '{direccion}': ['direccion', 'dirección', 'address', 'calle', 'street', 'domicilio', 'via', 'avenida', 'avenue', 'addr', 'direccion_envio'],
    '{c_postal}': ['c_postal', 'cp', 'postal', 'codigo_postal', 'codigopostal', 'zip', 'zipcode', 'postcode', 'cod_postal', 'codpostal'],
    '{ciudad}': ['ciudad', 'city', 'localidad', 'poblacion', 'población', 'town', 'municipio', 'locality', 'loc'],
    '{provincia}': ['provincia', 'province', 'estado', 'state', 'region', 'región', 'comunidad', 'county', 'prov'],
    '{pais}': ['pais', 'país', 'country', 'nacion', 'nation'],
    '{telefono}': ['telefono', 'teléfono', 'phone', 'tel', 'movil', 'móvil', 'mobile', 'celular', 'cell', 'fono', 'tlf', 'telf'],
    '{email}': ['email', 'e-mail', 'mail', 'correo', 'correo_electronico'],
    '{referencia}': ['referencia', 'reference', 'ref', 'pedido', 'order', 'numero_pedido', 'numpedido', 'id', 'codigo', 'code'],
    '{remitente}': ['remitente', 'sender', 'from', 'origen', 'emisor'],
  }

  // Auto-mapeo inteligente basado en nombres de columnas
  const autoMap = () => {
    const newMapping = {}
    
    columns.forEach(column => {
      const columnLower = column.toLowerCase().replace(/[^a-záéíóúñ]/g, '')
      
      for (const [shortcode, keywords] of Object.entries(MAPPING_KEYWORDS)) {
        // Si ya está mapeado este shortcode, saltar
        if (newMapping[shortcode]) continue
        
        // Buscar coincidencia con palabras clave
        const match = keywords.some(keyword => {
          const keywordClean = keyword.replace(/[^a-záéíóúñ]/g, '')
          return columnLower.includes(keywordClean) || keywordClean.includes(columnLower)
        })
        
        if (match) {
          newMapping[shortcode] = column
          break
        }
      }
    })
    
    setColumnMapping(prev => ({ ...prev, ...newMapping }))
  }

  // Drag & Drop handlers
  const handleDragOver = (e) => {
    e.preventDefault()
    e.currentTarget.classList.add('border-blue-500', 'bg-blue-50')
  }

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50')
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50')
    const file = e.dataTransfer.files[0]
    if (file) handleFileUpload(file)
  }

  // Calcular etiquetas por página
  const labelsPerPage = useMemo(() => {
    const pageWidth = A4_WIDTH_MM - (labelConfig.marginLeft * 2)
    const pageHeight = A4_HEIGHT_MM - (labelConfig.marginTop * 2)
    
    const cols = Math.floor((pageWidth + labelConfig.gapX) / (labelConfig.width + labelConfig.gapX))
    const rows = Math.floor((pageHeight + labelConfig.gapY) / (labelConfig.height + labelConfig.gapY))
    
    return { cols: Math.max(1, cols), rows: Math.max(1, rows), total: Math.max(1, cols * rows) }
  }, [labelConfig])

  // Generar contenido de etiqueta reemplazando shortcodes (ahora con HTML)
  const generateLabelContent = (row) => {
    let content = labelConfig.template
    
    Object.entries(columnMapping).forEach(([shortcode, columnName]) => {
      if (columnName && row[columnName] !== undefined) {
        content = content.replaceAll(shortcode, row[columnName] || '')
      }
    })
    
    // Limpiar shortcodes no mapeados
    AVAILABLE_SHORTCODES.forEach(({ code }) => {
      content = content.replaceAll(code, '')
    })
    
    return content
  }

  // Renderizar contenido de etiqueta como HTML
  const renderLabelContent = (row) => {
    const content = generateLabelContent(row)
    return <div dangerouslySetInnerHTML={{ __html: content }} />
  }

  // Agrupar datos en páginas
  const pages = useMemo(() => {
    const result = []
    for (let i = 0; i < data.length; i += labelsPerPage.total) {
      result.push(data.slice(i, i + labelsPerPage.total))
    }
    return result.length > 0 ? result : [[]]
  }, [data, labelsPerPage.total])

  // Renderizar paso 1: Subir archivo
  const renderUploadStep = () => (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
        📁 Subir archivo de datos
      </h2>
      
      <div
        className="border-4 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer transition-all hover:border-blue-400 hover:bg-gray-50"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => document.getElementById('fileInput').click()}
      >
        <div className="text-6xl mb-4">📄</div>
        <p className="text-xl text-gray-600 mb-2">
          Arrastra tu archivo CSV o Excel aquí
        </p>
        <p className="text-gray-400">o haz clic para seleccionar</p>
        
        <input
          id="fileInput"
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0])}
        />
      </div>
      
      <p className="text-sm text-gray-500 mt-4 text-center">
        Formatos soportados: CSV, XLSX, XLS
      </p>
    </div>
  )

  // Renderizar paso 2: Mapear columnas
  const renderMappingStep = () => (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        🔗 Asignar columnas a shortcodes
      </h2>
      
      {/* Vista previa de datos */}
      <div className="mb-6 overflow-x-auto">
        <h3 className="font-semibold text-gray-700 mb-2">Vista previa de datos ({data.length} filas):</h3>
        <table className="min-w-full bg-white border border-gray-200 rounded-lg text-sm">
          <thead className="bg-gray-100">
            <tr>
              {columns.map((col) => (
                <th key={col} className="px-3 py-2 text-left border-b font-medium text-gray-700">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 3).map((row, i) => (
              <tr key={i} className="border-b hover:bg-gray-50">
                {columns.map((col) => (
                  <td key={col} className="px-3 py-2 text-gray-600">
                    {row[col]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Mapeo de shortcodes */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-700">
            Asigna cada shortcode a una columna:
          </h3>
          
          {/* Botón de auto-mapeo */}
          <button
            onClick={autoMap}
            className="flex items-center gap-2 px-4 py-2 rounded-lg transition text-sm font-medium bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600 shadow-md hover:shadow-lg"
          >
            <span>✨</span>
            <span>Auto-mapear</span>
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AVAILABLE_SHORTCODES.map(({ code, label }) => (
            <div key={code} className="flex items-center gap-3">
              <code className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-mono min-w-[140px]">
                {code}
              </code>
              <span className="text-gray-500">→</span>
              <select
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={columnMapping[code] || ''}
                onChange={(e) => setColumnMapping({ ...columnMapping, [code]: e.target.value })}
              >
                <option value="">-- No asignado --</option>
                {columns.map((col) => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
      
      <div className="flex justify-between mt-6">
        <button
          onClick={() => { setStep(1); setData([]); setColumns([]); setColumnMapping({}) }}
          className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
        >
          ← Volver
        </button>
        <button
          onClick={() => setStep(3)}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Continuar →
        </button>
      </div>
    </div>
  )

  // Renderizar paso 3: Configurar etiqueta
  const renderConfigStep = () => (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        ⚙️ Configurar etiquetas
      </h2>
      
      {/* 3 columnas de configuración */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Columna 1: Configuración de tamaño */}
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <h3 className="font-semibold text-gray-700 mb-3">📐 Tamaño y márgenes</h3>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Ancho (mm)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.width}
                onChange={(e) => setLabelConfig({ ...labelConfig, width: Number(e.target.value) })}
                min="20"
                max="200"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Alto (mm)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.height}
                onChange={(e) => setLabelConfig({ ...labelConfig, height: Number(e.target.value) })}
                min="10"
                max="200"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Margen sup. página (mm)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.marginTop}
                onChange={(e) => setLabelConfig({ ...labelConfig, marginTop: Number(e.target.value) })}
                min="0"
                max="50"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Margen izq. página (mm)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.marginLeft}
                onChange={(e) => setLabelConfig({ ...labelConfig, marginLeft: Number(e.target.value) })}
                min="0"
                max="50"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Separación H (mm)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.gapX}
                onChange={(e) => setLabelConfig({ ...labelConfig, gapX: Number(e.target.value) })}
                min="0"
                max="20"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Separación V (mm)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.gapY}
                onChange={(e) => setLabelConfig({ ...labelConfig, gapY: Number(e.target.value) })}
                min="0"
                max="20"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Padding interior (mm)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.paddingInner}
                onChange={(e) => setLabelConfig({ ...labelConfig, paddingInner: Number(e.target.value) })}
                min="0"
                max="10"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Fuente (pt)</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                value={labelConfig.fontSize}
                onChange={(e) => setLabelConfig({ ...labelConfig, fontSize: Number(e.target.value) })}
                min="6"
                max="24"
              />
            </div>
          </div>
          
          <div className="mt-3 p-2 bg-blue-50 rounded-lg text-xs text-blue-800">
            <strong>Info:</strong> {labelsPerPage.cols} × {labelsPerPage.rows} = {labelsPerPage.total} etiquetas/hoja
          </div>
        </div>
        
        {/* Columna 2: Logo / Marca de agua */}
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <h3 className="font-semibold text-gray-700 mb-3">🖼️ Logo / Marca de agua</h3>
          
          <div className="space-y-3">
            {/* Selector de imagen */}
            <div>
              <div className="flex items-center gap-2">
                <label className="flex-1 cursor-pointer">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-3 text-center hover:border-blue-400 hover:bg-gray-50 transition text-sm">
                    {labelConfig.logo ? (
                      <div className="flex items-center justify-center gap-2">
                        <img src={labelConfig.logo} alt="Logo" className="h-8 object-contain" />
                        <span className="text-xs text-gray-600">Logo cargado</span>
                      </div>
                    ) : (
                      <span className="text-gray-500 text-xs">📷 Clic para subir logo</span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleLogoUpload(e.target.files[0])}
                  />
                </label>
                {labelConfig.logo && (
                  <button
                    onClick={() => setLabelConfig({ ...labelConfig, logo: null })}
                    className="px-2 py-1 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            
            {labelConfig.logo && (
              <>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Opacidad: {labelConfig.logoOpacity}%
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={labelConfig.logoOpacity}
                    onChange={(e) => setLabelConfig({ ...labelConfig, logoOpacity: Number(e.target.value) })}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Tamaño: {labelConfig.logoSize}%
                  </label>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={labelConfig.logoSize}
                    onChange={(e) => setLabelConfig({ ...labelConfig, logoSize: Number(e.target.value) })}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Posición X: {labelConfig.logoX}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={labelConfig.logoX}
                      onChange={(e) => setLabelConfig({ ...labelConfig, logoX: Number(e.target.value) })}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Posición Y: {labelConfig.logoY}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={labelConfig.logoY}
                      onChange={(e) => setLabelConfig({ ...labelConfig, logoY: Number(e.target.value) })}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        
        {/* Columna 3: Plantilla de etiqueta con editor */}
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <h3 className="font-semibold text-gray-700 mb-3">✏️ Plantilla de etiqueta</h3>
          
          {/* Barra de herramientas del editor */}
          <div className="flex flex-wrap gap-1 mb-2 p-2 bg-gray-100 rounded-lg">
            <button
              onClick={() => execCommand('bold')}
              className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded hover:bg-gray-200 font-bold text-sm"
              title="Negrita"
            >
              B
            </button>
            <button
              onClick={() => execCommand('italic')}
              className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded hover:bg-gray-200 italic text-sm"
              title="Cursiva"
            >
              I
            </button>
            <button
              onClick={() => execCommand('underline')}
              className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded hover:bg-gray-200 underline text-sm"
              title="Subrayado"
            >
              U
            </button>
            <div className="w-px bg-gray-300 mx-1" />
            <button
              onClick={() => execCommand('justifyLeft')}
              className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded hover:bg-gray-200 text-xs"
              title="Alinear izquierda"
            >
              ≡←
            </button>
            <button
              onClick={() => execCommand('justifyCenter')}
              className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded hover:bg-gray-200 text-xs"
              title="Centrar"
            >
              ≡
            </button>
            <button
              onClick={() => execCommand('justifyRight')}
              className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded hover:bg-gray-200 text-xs"
              title="Alinear derecha"
            >
              →≡
            </button>
            <button
              onClick={() => execCommand('justifyFull')}
              className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded hover:bg-gray-200 text-xs"
              title="Justificar"
            >
              ⊞
            </button>
            <div className="w-px bg-gray-300 mx-1" />
            <input
              type="color"
              onChange={(e) => execCommand('foreColor', e.target.value)}
              className="w-8 h-8 p-0 border border-gray-300 rounded cursor-pointer"
              title="Color de texto"
              defaultValue="#000000"
            />
          </div>
          
          {/* Shortcodes */}
          <div className="flex flex-wrap gap-1 mb-2">
            {AVAILABLE_SHORTCODES.map(({ code }) => (
              <button
                key={code}
                onClick={() => insertShortcode(code)}
                className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-1.5 py-0.5 rounded transition"
              >
                {code}
              </button>
            ))}
          </div>
          
          {/* Editor contenteditable */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning={true}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[100px] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 overflow-auto"
            onBlur={updateTemplateFromEditor}
            style={{ fontSize: `${labelConfig.fontSize}pt` }}
          />
        </div>
      </div>
      
      {/* Vista previa debajo de las 3 columnas */}
      <div className="mt-6 bg-white rounded-xl shadow-sm border p-6">
        <h3 className="font-semibold text-gray-700 mb-4">👁️ Vista previa de etiqueta</h3>
        <div className="flex justify-center">
          <div
            className="border-2 border-dashed border-gray-300 rounded bg-white overflow-hidden relative"
            style={{
              width: `${labelConfig.width * MM_TO_PX}px`,
              height: `${labelConfig.height * MM_TO_PX}px`,
              fontSize: `${labelConfig.fontSize}pt`,
              padding: `${labelConfig.paddingInner * MM_TO_PX}px`,
            }}
          >
            {/* Logo de fondo */}
            {labelConfig.logo && (
              <div
                className="absolute pointer-events-none"
                style={{
                  opacity: labelConfig.logoOpacity / 100,
                  left: `${labelConfig.logoX}%`,
                  top: `${labelConfig.logoY}%`,
                  transform: 'translate(-50%, -50%)',
                  width: `${labelConfig.logoSize}%`,
                  height: `${labelConfig.logoSize}%`,
                }}
              >
                <img
                  src={labelConfig.logo}
                  alt=""
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="relative z-10 leading-tight">
              {data[0] ? renderLabelContent(data[0]) : <div dangerouslySetInnerHTML={{ __html: labelConfig.template }} />}
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex justify-between mt-6">
        <button
          onClick={() => setStep(2)}
          className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
        >
          ← Volver
        </button>
        <button
          onClick={() => setStep(4)}
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          Ver vista previa →
        </button>
      </div>
    </div>
  )

  // Renderizar paso 4: Vista previa e impresión
  const renderPreviewStep = () => (
    <div>
      {/* Controles (no se imprimen) */}
      <div className="no-print max-w-4xl mx-auto mb-6">
        <div className="flex items-center justify-between bg-white rounded-xl shadow-sm border p-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              🖨️ Vista previa de impresión
            </h2>
            <p className="text-sm text-gray-500">
              {data.length} etiquetas en {pages.length} página(s)
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setStep(3)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
            >
              ← Editar
            </button>
            <button
              onClick={() => window.print()}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
            >
              <span>🖨️</span> Imprimir
            </button>
          </div>
        </div>
      </div>
      
      {/* Área de impresión */}
      <div id="print-area">
        {pages.map((pageData, pageIndex) => (
          <div
            key={pageIndex}
            className="a4-page bg-white"
            style={{
              '--print-padding-y': `${labelConfig.marginTop}mm`,
              '--print-padding-x': `${labelConfig.marginLeft}mm`,
              padding: `${labelConfig.marginTop}mm ${labelConfig.marginLeft}mm`,
            }}
          >
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${labelsPerPage.cols}, ${labelConfig.width}mm)`,
                gap: `${labelConfig.gapY}mm ${labelConfig.gapX}mm`,
              }}
            >
              {pageData.map((row, labelIndex) => (
                <div
                  key={labelIndex}
                  className="label-item border border-gray-300 overflow-hidden bg-white box-border relative"
                  style={{
                    width: `${labelConfig.width}mm`,
                    height: `${labelConfig.height}mm`,
                    fontSize: `${labelConfig.fontSize}pt`,
                    padding: `${labelConfig.paddingInner}mm`,
                  }}
                >
                  {/* Logo marca de agua */}
                  {labelConfig.logo && (
                    <div
                      className="absolute pointer-events-none print-logo"
                      style={{
                        opacity: labelConfig.logoOpacity / 100,
                        left: `${labelConfig.logoX}%`,
                        top: `${labelConfig.logoY}%`,
                        transform: 'translate(-50%, -50%)',
                        width: `${labelConfig.logoSize}%`,
                        height: `${labelConfig.logoSize}%`,
                      }}
                    >
                      <img
                        src={labelConfig.logo}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <div className="leading-tight relative z-10">
                    {renderLabelContent(row)}
                  </div>
                </div>
              ))}
            </div>
            
            {/* Número de página (no se imprime) */}
            <div className="no-print text-center text-sm text-gray-400 py-2 absolute bottom-0 left-0 right-0">
              Página {pageIndex + 1} de {pages.length}
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="no-print bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              🏷️ Etiquetator
            </h1>
            
            {/* Progress steps */}
            {step < 4 && (
              <div className="flex items-center gap-2 text-sm">
                {[
                  { num: 1, label: 'Subir' },
                  { num: 2, label: 'Mapear' },
                  { num: 3, label: 'Configurar' },
                  { num: 4, label: 'Imprimir' },
                ].map((s, i) => (
                  <div key={s.num} className="flex items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-medium ${
                        step >= s.num
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-500'
                      }`}
                    >
                      {s.num}
                    </div>
                    <span className={`ml-1 hidden sm:inline ${step >= s.num ? 'text-blue-600' : 'text-gray-400'}`}>
                      {s.label}
                    </span>
                    {i < 3 && <div className="w-8 h-0.5 bg-gray-200 mx-2" />}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
      
      {/* Main content */}
      <main className={`${step < 4 ? 'max-w-6xl mx-auto px-4 py-8' : 'py-4'}`}>
        {step === 1 && renderUploadStep()}
        {step === 2 && renderMappingStep()}
        {step === 3 && renderConfigStep()}
        {step === 4 && renderPreviewStep()}
      </main>
      
      {/* Footer */}
      <footer className="no-print text-center py-4 text-sm text-gray-400">
        Etiquetator - Generador de etiquetas de envío
      </footer>
    </div>
  )
}

export default App
