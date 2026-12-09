def ejecutar(String comando) {
    if (isUnix()) { sh comando } else { bat comando }
}

def salidaDe(String comando) {
    return isUnix() ? sh(returnStdout: true, script: comando).trim()
                    : bat(returnStdout: true, script: "@${comando}").trim()
}

def archivos(String carpeta, String patron) {
    def salida = isUnix() ? sh(returnStdout: true, script: "ls ${carpeta}/${patron} 2>/dev/null || true")
                          : bat(returnStdout: true, script: "@dir /b ${carpeta}\\${patron} 2>nul || exit /b 0")
    return salida.readLines().collect { it.trim() }.findAll { it }.collect { it.tokenize('/\\').last() }
}

def apagarAppDePruebas() {
    if (isUnix()) {
        sh 'fuser -k 3000/tcp 3001/tcp || true'
    } else {
        powershell '''
            Get-NetTCPConnection -LocalPort 3000,3001 -State Listen -ErrorAction SilentlyContinue |
                ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
        '''
    }
}

def hayFuncionales() { return params.PRUEBAS_SELENIUM && fileExists('pruebas-funcionales/pom.xml') }
def hayRendimiento() { return params.PRUEBAS_RENDIMIENTO && fileExists('pruebas-rendimiento/umbrales.json') }
def haySeguridad()   { return params.PRUEBAS_SEGURIDAD && fileExists('pruebas-seguridad/obtener-token.js') }
def hayApi()         { return params.PRUEBAS_API && fileExists('pruebas-api') }
def necesitaApp()    { return hayFuncionales() || hayApi() || hayRendimiento() || haySeguridad() }

pipeline {
    agent any

    triggers {
        pollSCM('H/5 * * * *')
    }

    parameters {
        booleanParam(name: 'PRUEBAS_SELENIUM', defaultValue: true,
            description: 'TEST-02 · Pruebas funcionales Maven + Selenium (backend EN MEMORIA; necesita Chrome)')
        booleanParam(name: 'PRUEBAS_API', defaultValue: true,
            description: 'API · Pruebas automatizadas de API: códigos HTTP, tiempos y valores de negocio (carpeta pruebas-api/)')
        booleanParam(name: 'PRUEBAS_RENDIMIENTO', defaultValue: true,
            description: 'REN · Pruebas de rendimiento con JMeter (carpeta pruebas-rendimiento/)')
        string(name: 'JMETER_HOME', defaultValue: 'C:\\apache-jmeter-5.6.3',
            description: 'Carpeta donde está instalado JMeter (la que contiene bin\\jmeter.bat)')
        string(name: 'JMETER_HILOS', defaultValue: '10', description: 'Usuarios simultáneos por grupo')
        string(name: 'JMETER_DURACION', defaultValue: '60', description: 'Segundos de carga')
        booleanParam(name: 'PRUEBAS_SEGURIDAD', defaultValue: true,
            description: 'SEG · npm audit + OWASP ZAP sin Docker (carpeta pruebas-seguridad/)')
        string(name: 'ZAP_HOME', defaultValue: 'C:\\Program Files\\ZAP\\Zed Attack Proxy',
            description: 'Carpeta donde está instalado ZAP (la que contiene zap.bat)')
        booleanParam(name: 'ZAP_FALLA_BUILD', defaultValue: true,
            description: 'Si ZAP encuentra alertas de riesgo ALTO el build falla (si no, queda inestable)')
        booleanParam(name: 'DESPLEGAR_DOCKER', defaultValue: false,
            description: 'DOC · Al final, construir y levantar la app con docker compose (necesita Docker Desktop)')
    }

    tools {
        nodejs 'node20'
        maven 'maven3'
        jdk 'jdk17'
    }

    environment {
        CI = 'true'
        JEST_JUNIT_OUTPUT_DIR = 'reportes'
    }

    options {
        timestamps()
        timeout(time: 90, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '15'))
        disableConcurrentBuilds()   
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Pruebas unitarias') {
            parallel {
                stage('Backend (Jest)') {
                    steps {
                        dir('backend') {
                            ejecutar 'npm ci'
                            ejecutar 'npm run test:ci'
                        }
                    }
                }
                stage('Frontend (Jest)') {
                    steps {
                        dir('frontend') {
                            ejecutar 'npm ci'
                            ejecutar 'npm run test:ci'
                        }
                    }
                }
            }
        }

        stage('Levantar app de pruebas') {
            when { expression { necesitaApp() } }
            environment {
                PERSISTENCIA = 'memoria'                 
                LOGIN_MAX_INTENTOS = '100000'             
                TOKEN_SECRETO = 'secreto-solo-para-pruebas-jenkins'
                PORT = '3001'
                REACT_APP_API_URL = 'http://localhost:3001'
            }
            steps {
                script { apagarAppDePruebas() }
                dir('backend') {
                    script {
                        if (isUnix()) {
                            sh '(nohup node index.js > backend.log 2>&1 &)'
                        } else {
                            bat 'start "bichomania-backend" /B cmd /c "node index.js > backend.log 2>&1"'
                        }
                    }
                }
                dir('frontend') {
          
                    withEnv(['CI=false']) {
                        ejecutar 'npm run build'
                    }
                    script {
                        if (isUnix()) {
                            sh '(nohup npx --yes serve -s build -l 3000 > frontend.log 2>&1 &)'
                        } else {
                            bat 'start "bichomania-frontend" /B cmd /c "npx --yes serve -s build -l 3000 > frontend.log 2>&1"'
                        }
                    }
                }
                script {
                    if (isUnix()) {
                        sh 'for i in $(seq 1 60); do curl -sf localhost:3001/productos >/dev/null && curl -sf localhost:3000 >/dev/null && exit 0; sleep 2; done; exit 1'
                    } else {
                        powershell '''
                            for ($i = 0; $i -lt 60; $i++) {
                                try { Invoke-WebRequest http://localhost:3001/productos -UseBasicParsing | Out-Null
                                      Invoke-WebRequest http://localhost:3000 -UseBasicParsing | Out-Null; exit 0 } catch { Start-Sleep 2 }
                            }
                            Write-Host "El backend o el frontend no levantaron: revisa backend/backend.log y frontend/frontend.log"
                            exit 1
                        '''
                    }
                }
            }
        }

        stage('Pruebas funcionales (Maven + Selenium)') {
            when { expression { hayFuncionales() } }
            steps {
                dir('pruebas-funcionales') {
                    ejecutar 'mvn -B test -Dheadless=true -DurlBase=http://localhost:3000 -DurlApi=http://localhost:3001'
                }
            }
        }

        stage('Pruebas de API') {
            when { expression { hayApi() } }
            steps {
               
                dir('pruebas-api/reportes') { writeFile file: '.gitkeep', text: '' }
                script {
               
                    def pruebas = archivos('pruebas-api', '*.test.js').collect { "pruebas-api/${it}" }.join(' ')
                    if (!pruebas) { error 'No hay archivos *.test.js en pruebas-api/' }
                    ejecutar "node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=junit --test-reporter-destination=pruebas-api/reportes/junit-api.xml ${pruebas}"
                }
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: 'pruebas-api/reportes/*.xml'
                }
            }
        }

        stage('Pruebas de rendimiento (JMeter)') {
            when { expression { hayRendimiento() } }
            steps {
                dir('pruebas-rendimiento') {
                    script {
                        def jmeter = isUnix() ? "${params.JMETER_HOME}/bin/jmeter" : "\"${params.JMETER_HOME}\\bin\\jmeter.bat\""
                        if (isUnix()) { sh 'rm -rf resultados reporte && mkdir resultados reporte' }
                        else {
                            bat '''
                                if exist resultados rmdir /s /q resultados
                                if exist reporte rmdir /s /q reporte
                                mkdir resultados
                                mkdir reporte
                            '''
                        }
                        for (plan in archivos('.', '*.jmx')) {
                            def nombre = plan.replace('.jmx', '')
                            ejecutar "${jmeter} -n -t ${plan} -l resultados/${nombre}.jtl -j resultados/${nombre}.log " +
                                     "-e -o reporte/${nombre} -JHOST=localhost -JPUERTO=3001 " +
                                     "-JHILOS=${params.JMETER_HILOS} -JDURACION=${params.JMETER_DURACION}"
                        }
        
                        ejecutar 'node verificar-umbrales.js resultados umbrales.json'
                    }
                }
            }
            post {
                always {
                    archiveArtifacts allowEmptyArchive: true, artifacts: 'pruebas-rendimiento/reporte/**, pruebas-rendimiento/resultados/**'
                }
            }
        }

        stage('Pruebas de seguridad') {
            when { expression { haySeguridad() } }
            stages {
                stage('npm audit') {
                    steps
                    {

                        catchError(buildResult: 'UNSTABLE', stageResult: 'UNSTABLE') {
                            ejecutar 'node pruebas-seguridad/auditar-dependencias.js'
                        }
                    }
                }
                stage('OWASP ZAP') {
                    steps {
                        script {
                            def tokenCliente = salidaDe('node pruebas-seguridad/obtener-token.js cliente')
                            def tokenEmpleado = salidaDe('node pruebas-seguridad/obtener-token.js empleado')
                            def resultado = params.ZAP_FALLA_BUILD ? 'FAILURE' : 'UNSTABLE'
                            withEnv(["ZAP_TOKEN_CLIENTE=${tokenCliente}", "ZAP_TOKEN_EMPLEADO=${tokenEmpleado}",
                                     "ZAP_REPORTES=${env.WORKSPACE}/pruebas-seguridad/reportes"]) {
                                for (plan in archivos('pruebas-seguridad', 'zap-*.yaml')) {
                                    catchError(buildResult: resultado, stageResult: resultado)
                                    {
                                        if (isUnix()) {
                                            sh "cd '${params.ZAP_HOME}' && ./zap.sh -cmd -port 8090 -dir '${env.WORKSPACE}/zap-home' -autorun '${env.WORKSPACE}/pruebas-seguridad/${plan}'"
                                        } else {
                                            bat "pushd \"${params.ZAP_HOME}\" && zap.bat -cmd -port 8090 -dir \"%WORKSPACE%\\zap-home\" -autorun \"%WORKSPACE%\\pruebas-seguridad\\${plan}\""
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            post {
                always {
                    archiveArtifacts allowEmptyArchive: true, artifacts: 'pruebas-seguridad/reportes/**'
                }
            }
        }

        stage('Apagar app de pruebas') {
            when { expression { necesitaApp() } }
            steps {
                script { apagarAppDePruebas() }
            }
        }

        stage('Análisis SonarQube') {
            steps {
                script {
                    def scanner = tool 'sonar-scanner'
                    withSonarQubeEnv('SonarQube') {
                        if (isUnix()) {
                            sh "${scanner}/bin/sonar-scanner"
                        } else {
                            bat "\"${scanner}\\bin\\sonar-scanner.bat\""
                        }
                    }
                }
            }
        }

        stage('Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: false
                }
            }
        }

        stage('Despliegue (Docker)') {
            when { expression { params.DESPLEGAR_DOCKER && fileExists('docker-compose.yml') } }
            steps {
                ejecutar 'docker compose up -d --build'
                script {
                    if (isUnix()) {
                        sh 'for i in $(seq 1 60); do curl -sf localhost:8001/productos >/dev/null && curl -sf localhost:8000 >/dev/null && exit 0; sleep 3; done; docker compose logs; exit 1'
                    } else {
                        powershell '''
                            for ($i = 0; $i -lt 60; $i++) {
                                try { Invoke-WebRequest http://localhost:8001/productos -UseBasicParsing | Out-Null
                                      Invoke-WebRequest http://localhost:8000 -UseBasicParsing | Out-Null; exit 0 } catch { Start-Sleep 3 }
                            }
                            docker compose logs
                            exit 1
                        '''
                    }
                }
                ejecutar 'docker compose ps'
            }
        }
    }

    post {
        always {
            script { apagarAppDePruebas() }
            junit allowEmptyResults: true, testResults: '''
                backend/reportes/*.xml,
                frontend/reportes/*.xml,
                pruebas-funcionales/target/surefire-reports/*.xml,
                pruebas-api/reportes/*.xml
            '''
            archiveArtifacts allowEmptyArchive: true, artifacts: 'backend/coverage/lcov-report/**, frontend/coverage/lcov-report/**, **/*.log'
        }
        success { echo 'Todas las pruebas pasaron y el análisis se envió a SonarQube.' }
        unstable { echo 'Build INESTABLE: revisa npm audit / ZAP en los artefactos (pruebas-seguridad/reportes).' }
        failure { echo 'Falló alguna etapa: revisa la pestaña "Test Result", los reportes de JMeter/ZAP o la consola.' }
    }
}