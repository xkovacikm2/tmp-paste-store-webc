{{- define "tmp-paste-store-webc.name" -}}
tmp-paste-store-webc
{{- end }}

{{- define "tmp-paste-store-webc.fullname" -}}
{{ .Release.Name }}-{{ include "tmp-paste-store-webc.name" . }}
{{- end }}

{{- define "tmp-paste-store-webc.labels" -}}
helm.sh/chart: {{ include "tmp-paste-store-webc.chart" . }}
{{ include "tmp-paste-store-webc.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{- define "tmp-paste-store-webc.selectorLabels" -}}
app.kubernetes.io/name: {{ include "tmp-paste-store-webc.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "tmp-paste-store-webc.chart" -}}
{{ .Chart.Name }}-{{ .Chart.Version | replace "+" "_" }}
{{- end }}

{{- define "tmp-paste-store-webc.backendUrl" -}}
{{- if .Values.backendUrl }}
{{ .Values.backendUrl }}
{{- else }}
http://tmp-paste-store:8080
{{- end }}
{{- end }}
